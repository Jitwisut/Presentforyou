-- Durations are set once on payment. Retain existing entitlements and sent link timestamps.
alter table public.gifts drop constraint gifts_tier_check,
  add constraint gifts_tier_check check (tier in ('free','days_7','days_15','month','year'));

create or replace function public.tier_duration(p_tier text) returns interval
language sql immutable as $$
  select case p_tier when 'days_7' then interval '7 days'
                     when 'days_15' then interval '15 days'
                     when 'month' then interval '30 days'
                     when 'year' then interval '365 days'
                     else interval '24 hours' end;
$$;

create or replace function public.ask_redeem(p_owner uuid, p_order uuid, p_hash text, p_transferred timestamptz)
returns boolean language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_transferred is null then return false; end if;
  select * into o from ask_orders where id=p_order and owner_id=p_owner;
  if not found or o.last_attempt is null or o.last_attempt < now()-interval '2 minutes'
    or p_transferred < date_trunc('minute',o.created_at) or p_transferred > now()+interval '1 minute'
    or p_transferred > o.created_at+interval '24 hours' then return false; end if;
  update gifts set ask_plan=o.plan, tier=case o.plan
    when 'sweet' then 'days_7'
    when 'forever' then 'days_15'
    when 'ultimate' then 'month'
  end
    where id=o.gift_id and owner_id=p_owner and type='ask' and status='draft' and ask_plan='free';
  if not found then return false; end if;
  update ask_orders set paid_at=now(),transfer_hash=p_hash where id=p_order;
  return true;
exception when unique_violation then return false;
end $$;
