-- Free mode: an admin switch that lets senders pick Lover or Forever for 0 baht (e.g. a launch promotion).
-- Turning it off brings the normal prices back at once; gifts already unlocked for free keep their package.

alter table public.site_settings drop constraint site_settings_key_check,
  add constraint site_settings_key_check check (key in ('payments_enabled', 'free_mode'));

-- Which gifts were unlocked for free, so the admin can tell them apart from paid ones.
alter table public.gifts add column free_unlocked_at timestamptz;

-- Same upgrade as a paid package order (see ask_redeem), but only while free mode is on and with no order row.
create function public.free_upgrade(p_owner uuid, p_gift uuid, p_package text) returns boolean
language plpgsql set search_path = public as $$
begin
  if p_package not in ('lover', 'forever') then return false; end if;
  if not exists (select 1 from site_settings where key = 'free_mode' and value = 'true'::jsonb) then return false; end if;
  update gifts set
    package = p_package,
    tier = case when p_package = 'lover' then 'days_15' else 'month' end,
    ask_plan = case when p_package = 'forever' and type = 'ask' then 'ultimate' else 'free' end,
    doll_plan = case when p_package = 'forever' and type = 'crochet' then 'duo' else 'free' end,
    free_unlocked_at = now()
    where id = p_gift and owner_id = p_owner and status = 'draft'
      and tier = 'free' and package = 'starter' and doll_plan = 'free' and ask_plan = 'free';
  return found;
end $$;

revoke all on function public.free_upgrade(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.free_upgrade(uuid, uuid, text) to service_role;
