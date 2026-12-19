-- "ต้นไม้ที่โตทุกวัน" (grow): a plant the sender and the recipient look after together.
-- A day counts as grown only when BOTH of them watered it that day (Bangkok calendar day, server clock).
-- At GROW_NEED grown days the plant blooms and the sender's hidden message opens.
-- Needs the Lover package or above: a link that lives 1 hour cannot grow a plant.
--
-- payload = { species, pot, name, from, to, message, photo }
-- message and photo are removed from what the recipient receives until the plant has bloomed.

alter table public.gifts
  drop constraint gifts_type_check,
  add constraint gifts_type_check check (type in
    ('bouquet','cake','crochet','photobooth','ask','christmas','snowglobe','card','jar','grow'));

alter table public.gifts add constraint grow_access check (
  type <> 'grow' or (not group_mode and (status='draft' or tier <> 'free'))
);

create table public.grow_waterings (
  gift_id    uuid not null references public.gifts(id) on delete cascade,
  day        date not null,
  role       text not null check (role in ('owner','recipient')),
  created_at timestamptz not null default now(),
  primary key (gift_id, day, role)
);
-- no policies: only the security definer functions below read or write it
alter table public.grow_waterings enable row level security;

create or replace function public.grow_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Bangkok')::date; $$;

create or replace function public.grow_need() returns int
language sql immutable as $$ select 7; $$;

create or replace function public.grow_days(p_gift uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from (
    select day from grow_waterings where gift_id = p_gift group by day having count(*) = 2
  ) t;
$$;

create or replace function public.grow_state(p_gift uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'grown', grow_days(p_gift),
    'need', grow_need(),
    'role', case when auth.uid() is not null and auth.uid() = (select owner_id from gifts where id = p_gift)
                 then 'owner' else 'recipient' end,
    'owner_today', exists (select 1 from grow_waterings where gift_id = p_gift and day = grow_today() and role = 'owner'),
    'recipient_today', exists (select 1 from grow_waterings where gift_id = p_gift and day = grow_today() and role = 'recipient'));
$$;

-- Until the plant has bloomed the message and photo do not leave the database.
create or replace function public.grow_visible(p jsonb, p_gift uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when grow_days(p_gift) >= grow_need() then p else (p - 'message' - 'photo') end;
$$;

-- Same body as the jar version of open_gift (20261219010000_jar.sql), plus the grow state and filtered payload.
create or replace function public.open_gift(p_slug text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  select * into g from gifts where slug = p_slug and status = 'sent';
  if not found then return null; end if;
  if g.unlock_at > now() then
    return jsonb_build_object('locked', true, 'unlock_at', g.unlock_at, 'server_now', now(),
                              'sender_name', g.sender_name, 'recipient_name', g.recipient_name, 'type', g.type);
  end if;
  if g.expires_at < now() then
    return jsonb_build_object('expired', true, 'sender_name', g.sender_name, 'type', g.type);
  end if;
  if g.opened_at is null and g.owner_id is distinct from auth.uid() then
    update gifts set opened_at = now() where id = g.id;
  end if;
  return jsonb_build_object(
    'type', g.type,
    'payload', case g.type when 'jar' then jar_visible(g.payload)
                           when 'grow' then grow_visible(g.payload, g.id)
                           else g.payload end,
    'grow', case when g.type = 'grow' then grow_state(g.id) end,
    'ask_plan', g.ask_plan, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'unlock_at', g.unlock_at, 'server_now', now(),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;

-- Water the plant. The sender is whoever is signed in as the gift's owner; everyone else counts as the recipient.
-- One watering per person per day; returns the new state and the (possibly newly unlocked) payload.
create or replace function public.water_grow(p_slug text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_role text;
begin
  select * into g from gifts where slug = p_slug and status = 'sent' and type = 'grow';
  if not found or g.unlock_at > now() or g.expires_at < now() then return null; end if;
  v_role := case when auth.uid() is not null and auth.uid() = g.owner_id then 'owner' else 'recipient' end;
  insert into grow_waterings(gift_id, day, role) values (g.id, grow_today(), v_role) on conflict do nothing;
  return jsonb_build_object('grow', grow_state(g.id), 'payload', grow_visible(g.payload, g.id));
end $$;

revoke all on function public.water_grow(text) from public;
grant execute on function public.water_grow(text) to anon, authenticated;
revoke all on function public.grow_days(uuid), public.grow_state(uuid), public.grow_visible(jsonb, uuid) from public, anon, authenticated;
