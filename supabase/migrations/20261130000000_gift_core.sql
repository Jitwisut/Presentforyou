-- presentforyou: shared core for every gift type (bouquet, cake, crochet, photobooth, ask)
-- Every gift is "a payload + a link". Recipients never read tables directly:
-- they go through security-definer functions that check unlock/expiry on the server clock.

create extension if not exists pgcrypto;

create or replace function public.random_slug(len int default 10)
returns text language sql volatile as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', (get_byte(gen_random_bytes(1), 0) % 31) + 1, 1), '')
  from generate_series(1, len);
$$;

create table public.gifts (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique default public.random_slug(10),
  group_token    text not null unique default public.random_slug(14),
  owner_id       uuid not null references auth.users(id) on delete cascade,
  type           text not null check (type in ('bouquet','cake','crochet','photobooth','ask')),
  payload        jsonb not null default '{}'::jsonb,
  sender_name    text check (char_length(sender_name) <= 60),
  recipient_name text check (char_length(recipient_name) <= 60),
  group_mode     boolean not null default false,
  tier           text not null default 'free' check (tier in ('free','month','year')),
  status         text not null default 'draft' check (status in ('draft','sent')),
  unlock_at      timestamptz,
  sent_at        timestamptz,
  expires_at     timestamptz,
  opened_at      timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint payload_size check (pg_column_size(payload) < 200000)
);
create index gifts_owner_idx on public.gifts(owner_id, created_at desc);

create table public.contributions (
  id         uuid primary key default gen_random_uuid(),
  gift_id    uuid not null references public.gifts(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  message    text not null default '' check (char_length(message) <= 500),
  flower     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index contributions_gift_idx on public.contributions(gift_id, created_at);

create table public.replies (
  id         uuid primary key default gen_random_uuid(),
  gift_id    uuid not null references public.gifts(id) on delete cascade,
  emoji      text check (char_length(emoji) <= 16),
  message    text check (char_length(message) <= 500),
  seen       boolean not null default false,
  created_at timestamptz not null default now(),
  constraint reply_not_empty check (emoji is not null or message is not null)
);
create index replies_gift_idx on public.replies(gift_id, created_at desc);

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger gifts_touch before update on public.gifts
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- RLS
alter table public.gifts enable row level security;
alter table public.contributions enable row level security;
alter table public.replies enable row level security;

create policy gifts_owner_select on public.gifts for select to authenticated
  using (owner_id = auth.uid());
create policy gifts_owner_insert on public.gifts for insert to authenticated
  with check (owner_id = auth.uid());
-- owners may edit until the recipient opens it
create policy gifts_owner_update on public.gifts for update to authenticated
  using (owner_id = auth.uid() and opened_at is null)
  with check (owner_id = auth.uid());
create policy gifts_owner_delete on public.gifts for delete to authenticated
  using (owner_id = auth.uid());

-- owners cannot touch tier / expiry / status columns directly (those go through functions)
revoke all on public.gifts from anon, authenticated;
grant select, delete on public.gifts to authenticated;
grant insert (owner_id, type, payload, sender_name, recipient_name, group_mode) on public.gifts to authenticated;
grant update (payload, sender_name, recipient_name, group_mode) on public.gifts to authenticated;

create policy contributions_owner_select on public.contributions for select to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
create policy contributions_owner_delete on public.contributions for delete to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
revoke all on public.contributions from anon, authenticated;
grant select, delete on public.contributions to authenticated;

create policy replies_owner_select on public.replies for select to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
create policy replies_owner_update on public.replies for update to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
revoke all on public.replies from anon, authenticated;
grant select on public.replies to authenticated;
grant update (seen) on public.replies to authenticated;

-- ---------------------------------------------------------------- functions

-- How long a link stays open after it unlocks, per tier.
create or replace function public.tier_duration(p_tier text) returns interval
language sql immutable as $$
  select case p_tier when 'year' then interval '365 days'
                     when 'month' then interval '30 days'
                     else interval '24 hours' end;
$$;

-- Owner sends a draft: fixes unlock time (scheduled send) and expiry.
create or replace function public.send_gift(p_id uuid, p_unlock_at timestamptz default null)
returns public.gifts language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_unlock timestamptz;
begin
  select * into g from gifts where id = p_id and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if g.opened_at is not null then raise exception 'already_opened'; end if;
  v_unlock := greatest(coalesce(p_unlock_at, now()), now());
  if v_unlock > now() + interval '400 days' then raise exception 'unlock_too_far'; end if;
  update gifts set status = 'sent', sent_at = coalesce(sent_at, now()),
                   unlock_at = v_unlock,
                   expires_at = v_unlock + tier_duration(tier)
   where id = p_id returning * into g;
  return g;
end $$;

-- Side-effect-free preview (used for link previews / page metadata; bots must not mark gifts opened).
create or replace function public.peek_gift(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'type', type, 'sender_name', sender_name, 'recipient_name', recipient_name,
    'unlock_at', unlock_at, 'expires_at', expires_at,
    'locked', unlock_at > now(), 'expired', expires_at < now(), 'server_now', now())
  from gifts where slug = p_slug and status = 'sent';
$$;

-- Recipient taps "open": returns the gift if unlocked and not expired, records first open.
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
  -- the sender previewing their own link doesn't count as "opened"
  if g.opened_at is null and g.owner_id is distinct from auth.uid() then
    update gifts set opened_at = now() where id = g.id;
  end if;
  return jsonb_build_object(
    'type', g.type, 'payload', g.payload, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;

-- Recipient reacts / writes back. Only while the gift is open.
create or replace function public.reply_to_gift(p_slug text, p_emoji text, p_message text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  select * into g from gifts where slug = p_slug and status = 'sent';
  if not found or g.unlock_at > now() or g.expires_at < now() then return false; end if;
  if (select count(*) from replies where gift_id = g.id) >= 50 then return false; end if;
  insert into replies(gift_id, emoji, message)
  values (g.id, nullif(left(p_emoji, 16), ''), nullif(left(btrim(p_message), 500), ''));
  return true;
end $$;

-- Group gift: friends open the invite link and see who already added something.
create or replace function public.get_group(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'type', g.type, 'recipient_name', g.recipient_name, 'sender_name', g.sender_name,
    'closed', g.status = 'sent' and g.unlock_at <= now(),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'flower', c.flower) order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb))
  from gifts g where g.group_token = p_token and g.group_mode;
$$;

create or replace function public.add_contribution(p_token text, p_name text, p_message text, p_flower jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  select * into g from gifts where group_token = p_token and group_mode;
  if not found then return false; end if;
  -- closes once the gift has been delivered to the recipient
  if g.status = 'sent' and g.unlock_at <= now() then return false; end if;
  if (select count(*) from contributions where gift_id = g.id) >= 40 then return false; end if;
  if pg_column_size(p_flower) > 2000 then return false; end if;
  insert into contributions(gift_id, name, message, flower)
  values (g.id, left(btrim(p_name), 40), left(coalesce(p_message, ''), 500), coalesce(p_flower, '{}'::jsonb));
  return true;
end $$;

revoke all on function public.send_gift(uuid, timestamptz) from public, anon;
grant execute on function public.send_gift(uuid, timestamptz) to authenticated;
grant execute on function public.peek_gift(text), public.open_gift(text),
  public.reply_to_gift(text, text, text), public.get_group(text),
  public.add_contribution(text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------- storage (photos + voice notes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-media', 'gift-media', true, 5242880,
        array['image/jpeg','image/png','image/webp','audio/webm','audio/mp4','audio/mpeg','audio/ogg'])
on conflict (id) do nothing;

create policy gift_media_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'gift-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy gift_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'gift-media' and (storage.foldername(name))[1] = auth.uid()::text);
