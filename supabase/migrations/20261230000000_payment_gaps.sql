-- A package taken for free has to be used: a draft keeps it until 7 days after free mode was turned off.
-- Before this, drafts made during a promotion could be saved up and sent at any time later without paying.
-- Safe to run before the matching web release, and at any time while free mode is on. Safe to run twice.
-- Run after 20261226000000_keep_gift.sql.

-- When free packages on drafts stop working; null while free mode is on (or was never used).
create or replace function public.free_drafts_end() returns timestamptz
language sql stable set search_path = public as $$
  select updated_at + interval '7 days' from site_settings where key = 'free_mode' and value = 'false'::jsonb;
$$;
revoke all on function public.free_drafts_end() from public, anon, authenticated;
grant execute on function public.free_drafts_end() to service_role;

-- Same body as 20261220010000_gift_recovery.sql, plus the check on free packages.
create or replace function public.send_gift(p_id uuid, p_unlock_at timestamptz default null)
returns public.gifts language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_unlock timestamptz;
begin
  select * into g from gifts where id = p_id and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if g.opened_at is not null then raise exception 'already_opened'; end if;
  if g.status = 'sent' then return g; end if;
  if g.free_unlocked_at is not null and free_drafts_end() <= now() then
    -- Not sent. The draft goes back to Starter with everything the sender made, so a package can be bought for it.
    -- Raising here would undo that, so the caller sees a row that is still a draft.
    update gifts set package = 'starter', tier = 'free', ask_plan = 'free', doll_plan = 'free', free_unlocked_at = null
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
