-- Cake: (1) open_gift also returns unlock_at + server_now so candles can melt on the server's clock,
--       (2) a public, opt-in cake showcase with likes and reports.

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
    'type', g.type, 'payload', g.payload, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'unlock_at', g.unlock_at, 'server_now', now(),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------- showcase

create table public.cake_showcase (
  id         uuid primary key default gen_random_uuid(),
  gift_id    uuid not null unique references public.gifts(id) on delete cascade,
  owner_id   uuid not null references auth.users(id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 40),
  design     jsonb not null,
  thumb      text not null check (char_length(thumb) <= 600),
  likes      int not null default 0,
  reports    int not null default 0,
  hidden     boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cake_showcase_top on public.cake_showcase(likes desc, created_at desc) where not hidden;
create index cake_showcase_new on public.cake_showcase(created_at desc) where not hidden;

create table public.showcase_likes (
  entry_id uuid not null references public.cake_showcase(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  primary key (entry_id, user_id)
);
create table public.showcase_reports (
  entry_id uuid not null references public.cake_showcase(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  primary key (entry_id, user_id)
);

alter table public.cake_showcase enable row level security;
alter table public.showcase_likes enable row level security;
alter table public.showcase_reports enable row level security;
-- owners can see their own entry (status, likes, hidden); everything else goes through functions
create policy showcase_owner_select on public.cake_showcase for select to authenticated using (owner_id = auth.uid());
revoke all on public.cake_showcase, public.showcase_likes, public.showcase_reports from anon, authenticated;
grant select on public.cake_showcase to authenticated;

-- The design only: words, photos, names, card and media are removed here, whatever the client sent.
create or replace function public.showcase_clean(p jsonb) returns jsonb
language sql immutable as $$
  select (p - 'card' - 'media' - 'photo' - 'floating')
         || jsonb_build_object(
              'writing', coalesce(p -> 'writing', '{}'::jsonb) || '{"text":""}'::jsonb,
              'cookie',  coalesce(p -> 'cookie',  '{}'::jsonb) || '{"text":""}'::jsonb,
              'photo', null,
              'card', jsonb_build_object('to', '', 'text', '', 'from', ''),
              'media', jsonb_build_object('photos', '[]'::jsonb, 'voice', null, 'music', null),
              'floating', '');
$$;

create or replace function public.showcase_publish(p_gift uuid, p_title text, p_thumb text)
returns uuid language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into g from gifts where id = p_gift and owner_id = auth.uid() and type = 'cake';
  if not found then raise exception 'not_found'; end if;
  if char_length(btrim(coalesce(p_title, ''))) = 0 then raise exception 'bad_title'; end if;
  -- the thumbnail must be the caller's own upload in our bucket
  if p_thumb is null or position('/storage/v1/object/public/gift-media/' || auth.uid()::text || '/' in p_thumb) = 0
     or p_thumb !~ '^https?://' then
    raise exception 'bad_thumb';
  end if;
  insert into cake_showcase(gift_id, owner_id, title, design, thumb)
  values (g.id, g.owner_id, left(btrim(p_title), 40), showcase_clean(g.payload), p_thumb)
  on conflict (gift_id) do update
    set title = excluded.title, design = excluded.design, thumb = excluded.thumb, updated_at = now()
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.showcase_unpublish(p_gift uuid)
returns boolean language sql security definer set search_path = public as $$
  with d as (delete from cake_showcase where gift_id = p_gift and owner_id = auth.uid() returning 1)
  select exists (select 1 from d);
$$;

create or replace function public.showcase_list(p_sort text default 'top', p_limit int default 60, p_offset int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id, 'title', e.title, 'thumb', e.thumb, 'likes', e.likes, 'created_at', e.created_at,
           'liked', exists (select 1 from showcase_likes l where l.entry_id = e.id and l.user_id = auth.uid()),
           'mine', e.owner_id = auth.uid())
         order by case when p_sort = 'new' then 0 else e.likes end desc, e.created_at desc), '[]'::jsonb)
  from (select * from cake_showcase where not hidden
        order by case when p_sort = 'new' then 0 else likes end desc, created_at desc
        limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) e;
$$;

create or replace function public.showcase_get(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', e.id, 'title', e.title, 'design', e.design, 'likes', e.likes,
           'liked', exists (select 1 from showcase_likes l where l.entry_id = e.id and l.user_id = auth.uid()),
           'mine', e.owner_id = auth.uid())
  from cake_showcase e where e.id = p_id and not e.hidden;
$$;

-- like (p_on = true) or unlike; one like per account, idempotent
create or replace function public.showcase_like(p_id uuid, p_on boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from cake_showcase where id = p_id and not hidden) then return null; end if;
  if p_on then
    insert into showcase_likes(entry_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  else
    delete from showcase_likes where entry_id = p_id and user_id = auth.uid();
  end if;
  select count(*) into n from showcase_likes where entry_id = p_id;
  update cake_showcase set likes = n where id = p_id;
  return jsonb_build_object('likes', n, 'liked', p_on);
end $$;

-- three different accounts reporting an entry hides it until someone reviews it
create or replace function public.showcase_report(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into showcase_reports(entry_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  select count(*) into n from showcase_reports where entry_id = p_id;
  update cake_showcase set reports = n, hidden = hidden or n >= 3 where id = p_id;
  return true;
end $$;

revoke all on function public.showcase_publish(uuid, text, text), public.showcase_unpublish(uuid),
  public.showcase_like(uuid, boolean), public.showcase_report(uuid) from public, anon;
grant execute on function public.showcase_publish(uuid, text, text), public.showcase_unpublish(uuid),
  public.showcase_like(uuid, boolean), public.showcase_report(uuid) to authenticated;
grant execute on function public.showcase_list(text, int, int), public.showcase_get(uuid) to anon, authenticated;
