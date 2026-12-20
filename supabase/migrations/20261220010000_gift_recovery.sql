-- Removal and enqueue commit together, including cascades from gifts.
create table public.clip_cleanup (
  path text primary key,
  queued_at timestamptz not null default now()
);
alter table public.clip_cleanup enable row level security;
revoke all on public.clip_cleanup from public, anon, authenticated;
grant select, delete on public.clip_cleanup to service_role;

create function public.queue_removed_clip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.clip_path is not null and (tg_op = 'DELETE' or new.clip_path is distinct from old.clip_path) then
    insert into public.clip_cleanup(path) values (old.clip_path) on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function public.queue_removed_clip() from public;
create trigger queue_clip after delete or update of clip_path on public.answers
for each row execute function public.queue_removed_clip();

create function public.remove_reaction_clip(p_gift uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.answers a set clip_path = null from public.gifts g
    where g.id = p_gift and a.gift_id = g.id and g.owner_id = auth.uid() and a.clip_path is not null;
  return found;
end $$;
revoke all on function public.remove_reaction_clip(uuid) from public;
grant execute on function public.remove_reaction_clip(uuid) to authenticated;

-- Concurrent retries must not change the original opening time.
create or replace function public.send_gift(p_id uuid, p_unlock_at timestamptz default null)
returns public.gifts language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_unlock timestamptz;
begin
  select * into g from gifts where id = p_id and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if g.opened_at is not null then raise exception 'already_opened'; end if;
  if g.status = 'sent' then return g; end if;
  if p_unlock_at <= clock_timestamp() then raise exception 'unlock_in_past'; end if;
  v_unlock := coalesce(p_unlock_at, now());
  if v_unlock > now() + interval '400 days' then raise exception 'unlock_too_far'; end if;
  update gifts set status = 'sent', sent_at = coalesce(sent_at, now()),
                   unlock_at = v_unlock,
                   expires_at = v_unlock + tier_duration(tier)
   where id = p_id returning * into g;
  return g;
end $$;

-- A file awaiting cleanup must not be attached again.
create function public.guard_retired_clip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.clip_path is not null and exists(select 1 from public.clip_cleanup where path = new.clip_path) then
    raise exception 'clip_removed';
  end if;
  return new;
end $$;
revoke all on function public.guard_retired_clip() from public;
create trigger retired_clip before update of clip_path on public.answers
for each row execute function public.guard_retired_clip();

-- Explicit privileges also support deployments without Supabase default grants.
grant select (gift_id, clip_path), update (clip_path) on public.answers to service_role;
grant select on public.gifts, public.cake_showcase, public.showcase_reports to service_role;
grant update (reports, hidden) on public.cake_showcase to service_role;
grant delete on public.showcase_reports to service_role;
create function public.retire_expired_clips() returns void
language sql set search_path = '' as $$
  update public.answers a set clip_path = null from public.gifts g
    where g.id = a.gift_id and g.expires_at < now() and a.clip_path is not null;
$$;
create function public.finish_clip_cleanup(paths text[]) returns void
language sql set search_path = '' as $$
  delete from public.clip_cleanup where path = any(paths);
$$;
revoke all on function public.retire_expired_clips(), public.finish_clip_cleanup(text[]) from public, anon, authenticated;
grant execute on function public.retire_expired_clips(), public.finish_clip_cleanup(text[]) to service_role;

-- Moderation: dismissal and visibility are independent. Keep hidden entries
-- in the review queue until an owner explicitly restores them.
create function public.dismiss_showcase_reports(p_entry uuid, p_admin uuid) returns void
language plpgsql set search_path = '' as $$
begin
  if not exists(select from public.admins where user_id = p_admin and role = 'owner') then
    raise exception 'forbidden';
  end if;
  perform 1 from public.cake_showcase where id = p_entry for update;
  if not found then raise exception 'not_found'; end if;
  delete from public.showcase_reports where entry_id = p_entry;
  update public.cake_showcase set reports = 0 where id = p_entry;
  insert into public.admin_audit(admin_id, action, detail)
    values(p_admin, 'showcase.clear_reports', jsonb_build_object('id', p_entry));
end $$;
revoke all on function public.dismiss_showcase_reports(uuid,uuid) from public, anon, authenticated;
grant execute on function public.dismiss_showcase_reports(uuid,uuid) to service_role;
