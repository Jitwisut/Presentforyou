-- Fixes from the audit of 2027-01-01. Run after 20261231010000_line_notify.sql and before the matching web release:
-- the web version that is live now keeps working with it.

-- ---------------------------------------------------------------- 1. a free doll package that ended
-- A Starter doll may only be one of the free animals and has no partner (constraint crochet_access).
create or replace function public.starter_doll(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select (p - 'partner') || case
    when coalesce(p->>'animal', 'bear') in
      ('bear','bunny','cat','puppy','frog','chick','piggy','penguin','dino','sheep','panda','hamster','cow','duck','seal') then '{}'::jsonb
    else '{"animal":"bear","color":"#D9A877","accent":"#FFF8EE"}'::jsonb end;
$$;
revoke all on function public.starter_doll(jsonb) from public, anon, authenticated;

-- Same body as 20261230000000_payment_gaps.sql. Before this, a doll with a paid animal or a partner broke
-- crochet_access here, so the draft could neither be sent nor get a new package.
create or replace function public.send_gift(p_id uuid, p_unlock_at timestamptz default null)
returns public.gifts language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_unlock timestamptz;
begin
  select * into g from gifts where id = p_id and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if g.opened_at is not null then raise exception 'already_opened'; end if;
  if g.status = 'sent' then return g; end if;
  if g.free_unlocked_at is not null and free_drafts_end() <= now() then
    -- Not sent. The draft goes back to Starter with everything Starter allows, so a package can be bought for it.
    -- Raising here would undo that, so the caller sees a row that is still a draft.
    update gifts set package = 'starter', tier = 'free', ask_plan = 'free', doll_plan = 'free', free_unlocked_at = null,
                     payload = case when type = 'crochet' then starter_doll(payload) else payload end
     where id = p_id returning * into g;
    return g;
  end if;
  if p_unlock_at <= clock_timestamp() then raise exception 'unlock_in_past'; end if;
  v_unlock := coalesce(p_unlock_at, now());
  if v_unlock > now() + interval '400 days' then raise exception 'unlock_too_far'; end if;
  update gifts set status = 'sent', sent_at = coalesce(sent_at, now()),
                   unlock_at = v_unlock,
                   expires_at = v_unlock + tier_duration(tier)
   where id = p_id returning * into g;
  return g;
end $$;

-- ---------------------------------------------------------------- 2. how much one account can create
-- Only for people (auth.uid() is set). Moving a guest's gifts to their account is an update, so it is never refused.
create or replace function public.limit_new_gifts() returns trigger
language plpgsql volatile security definer set search_path = public as $$
declare n_hour int; n_all int;
begin
  if auth.uid() is null then return new; end if;
  -- one at a time per account, so parallel requests cannot all pass the same count
  perform pg_advisory_xact_lock(hashtextextended('gifts:' || new.owner_id::text, 0));
  select count(*) filter (where created_at > now() - interval '1 hour'), count(*) into n_hour, n_all
    from gifts where owner_id = new.owner_id;
  if n_hour >= 40 or n_all >= 500 then raise exception 'gift_limit'; end if;
  return new;
end $$;
revoke all on function public.limit_new_gifts() from public, anon, authenticated;
drop trigger if exists gifts_limit on public.gifts;
create trigger gifts_limit before insert on public.gifts
  for each row execute function public.limit_new_gifts();

create or replace function public.media_upload_ok() returns boolean
language sql volatile security definer set search_path = '' as $$
  select count(*) filter (where o.created_at > now() - interval '1 hour') < 120 and count(*) < 2000
    from storage.objects o
   where o.bucket_id = 'gift-media' and o.name like auth.uid()::text || '/%';
$$;
revoke all on function public.media_upload_ok() from public, anon;
grant execute on function public.media_upload_ok() to authenticated;
alter policy gift_media_upload on storage.objects
  with check (bucket_id = 'gift-media' and (storage.foldername(name))[1] = auth.uid()::text and public.media_upload_ok());

-- ---------------------------------------------------------------- 3. files of a deleted gift
-- Deleting a gift queues its photos and voice notes in the same transaction; /api/cron/purge-clips removes the files
-- through the Storage API once a day (same pattern as clip_cleanup in 20261220010000_gift_recovery.sql).
create table public.media_cleanup (
  path text primary key,
  queued_at timestamptz not null default now()
);
alter table public.media_cleanup enable row level security;
revoke all on public.media_cleanup from public, anon, authenticated;

-- Anyone can write any text into their own gift, so only names nobody can guess (<uuid>/<uuid>.<ext>) are read from it.
-- Files named after a gift (cover-<slug>-, booth-<slug>-) are found by the deleted gift's own slug.
-- The folder is not always the owner's: friends upload to theirs, and a guest's gifts can move to an account.
create or replace function public.queue_gift_media() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_text text;
begin
  v_text := old.payload::text || ' ' || coalesce((select string_agg(c.flower::text, ' ') from public.contributions c where c.gift_id = old.id), '');
  insert into public.media_cleanup(path)
  with used as (
    select distinct m[1] as path
      from regexp_matches(v_text, 'gift-media/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.[a-z0-9]{2,5})', 'g') m
    union
    select s.thumb from public.cake_showcase s where s.gift_id = old.id
  ), folders as (
    select old.owner_id::text as folder union select split_part(path, '/', 1) from used
  )
  select o.name from storage.objects o where o.bucket_id = 'gift-media' and o.name in (select path from used)
  union
  select o.name from folders f join storage.objects o on o.bucket_id = 'gift-media'
     and (o.name like f.folder || '/cover-' || old.slug || '-%' or o.name like f.folder || '/booth-' || old.slug || '-%')
  on conflict (path) do update set queued_at = now();
  return old;
end $$;
revoke all on function public.queue_gift_media() from public, anon, authenticated;
-- before, so the friends' photos and the showcase entry are still there to read
create trigger queue_media before delete on public.gifts
  for each row execute function public.queue_gift_media();

-- The files that may go now. A copy of a gift uses the same files, so whatever another gift still shows leaves the queue;
-- deleting that gift later queues it again.
create or replace function public.media_cleanup_due(p_limit int default 1000) returns setof text
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.media_cleanup) then return; end if;
  delete from public.media_cleanup q using (
    select m[1] as path from public.gifts g, regexp_matches(g.payload::text || ' ' || g.extras::text, 'gift-media/([^"\\?#\s]+)', 'g') m
    union select m[1] from public.contributions c, regexp_matches(c.flower::text, 'gift-media/([^"\\?#\s]+)', 'g') m
    union select s.thumb from public.cake_showcase s
  ) used where q.path = used.path;
  return query select q.path from public.media_cleanup q order by q.queued_at limit least(greatest(p_limit, 1), 1000);
end $$;
create or replace function public.finish_media_cleanup(paths text[]) returns void
language sql security definer set search_path = '' as $$
  delete from public.media_cleanup where path = any(paths);
$$;
revoke all on function public.media_cleanup_due(int), public.finish_media_cleanup(text[]) from public, anon, authenticated;
grant execute on function public.media_cleanup_due(int), public.finish_media_cleanup(text[]) to service_role;

-- ---------------------------------------------------------------- 4. photobooth photos from friends
-- Same body as 20261130010000_booth_coshoot.sql, but the photo must be a file that really is in our bucket. The database does not
-- know its own web address, so the page that shows the strip also refuses any other host (src/lib/ownMedia.ts).
create or replace function public.claim_slot(p_token text, p_name text, p_slot int, p_photo text, p_message text default '')
returns text language plpgsql security definer set search_path = public as $$
declare g public.gifts; n int; v_path text;
begin
  select * into g from gifts where group_token = p_token and group_mode and type = 'photobooth';
  if not found then return 'not_found'; end if;
  if g.status = 'sent' and g.unlock_at <= now() then return 'closed'; end if;
  n := jsonb_array_length(coalesce(g.payload -> 'slots', '[]'::jsonb));
  if p_slot is null or p_slot < 0 or p_slot >= n then return 'bad_slot'; end if;
  if g.payload -> 'slots' -> p_slot ->> 'photo' is not null then return 'taken'; end if;
  v_path := substring(p_photo from '^https?://[^/?#@\s]+/storage/v1/object/public/gift-media/([0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{2,5})$');
  if v_path is null or char_length(p_photo) > 600
     or not exists (select 1 from storage.objects o where o.bucket_id = 'gift-media' and o.name = v_path) then return 'bad_photo'; end if;
  if char_length(btrim(coalesce(p_name, ''))) = 0 then return 'bad_name'; end if;
  begin
    insert into contributions(gift_id, name, message, flower)
    values (g.id, left(btrim(p_name), 40), left(coalesce(p_message, ''), 500),
            jsonb_build_object('slot', p_slot, 'photo', p_photo));
  exception when unique_violation then
    return 'taken';
  end;
  return 'ok';
end $$;

-- Same body as 20261130000000_gift_core.sql, but a photo strip only takes photos through claim_slot.
create or replace function public.add_contribution(p_token text, p_name text, p_message text, p_flower jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  select * into g from gifts where group_token = p_token and group_mode and type <> 'photobooth';
  if not found then return false; end if;
  -- closes once the gift has been delivered to the recipient
  if g.status = 'sent' and g.unlock_at <= now() then return false; end if;
  if (select count(*) from contributions where gift_id = g.id) >= 40 then return false; end if;
  if pg_column_size(p_flower) > 2000 then return false; end if;
  insert into contributions(gift_id, name, message, flower)
  values (g.id, left(btrim(p_name), 40), left(coalesce(p_message, ''), 500), coalesce(p_flower, '{}'::jsonb));
  return true;
end $$;

-- ---------------------------------------------------------------- 5. showcase reports
-- Reports only put a cake in the owner's review list (/admin/reports). Hiding it is the owner's decision, because three
-- throwaway accounts could hide anybody's cake. Entries that are hidden today stay hidden.
create or replace function public.showcase_report(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into showcase_reports(entry_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  update cake_showcase set reports = (select count(*) from showcase_reports where entry_id = p_id) where id = p_id;
  return true;
end $$;
