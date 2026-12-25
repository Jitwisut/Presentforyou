-- Keep a gift after sending: a sent gift can move to Lover or Forever, up to 7 days after its link ended.
-- The new lifetime starts at payment (or at the opening time if that is still ahead), and the link stays the same.
-- Safe to run before the matching web release: the current site only sells packages for drafts.
-- Run after 20261225010000_package_benefits.sql.

-- Lover -> Forever costs the difference and has its own order id.
alter table public.ask_orders drop constraint ask_price,
  add constraint ask_price check ((plan,baht) in (
    ('sweet',39),('forever',79),('ultimate',129),('single',39),('duo',59),('snowglobe',39),
    ('pkg_lover',39),('pkg_forever',59),('pkg_forever_up',20)));

-- A gift could only ever be paid for once. Now once per package, so a paid Lover can still pay the difference.
create unique index if not exists ask_orders_one_payment_per_plan on public.ask_orders(gift_id,plan) where paid_at is not null;
drop index if exists public.ask_orders_one_payment;

create or replace function public.can_upgrade(g public.gifts, p_package text) returns boolean
language sql immutable set search_path = public as $$
  select g.doll_plan = 'free' and g.ask_plan = 'free' and case p_package
    when 'lover' then g.package = 'starter' and g.tier = 'free'
    when 'forever' then g.package = 'lover' or (g.package = 'starter' and g.tier = 'free')
    else false end;
$$;

-- Last moment the sender may still upgrade a sent gift; null when there is nothing left to upgrade.
create or replace function public.keep_until(g public.gifts) returns timestamptz
language sql immutable set search_path = public as $$
  select case when g.status = 'sent' and can_upgrade(g, 'forever') then g.expires_at + interval '7 days' end;
$$;
revoke all on function public.can_upgrade(public.gifts,text), public.keep_until(public.gifts) from public, anon, authenticated;
grant execute on function public.can_upgrade(public.gifts,text), public.keep_until(public.gifts) to service_role;

-- Re-sending still never resets the clock. Only a change of tier does, and senders cannot write tier themselves.
create or replace function public.ask_keep_expiry() returns trigger language plpgsql as $$
begin
  if old.status='sent' then
    new.unlock_at:=old.unlock_at;
    if new.tier = old.tier then new.expires_at:=old.expires_at; end if;
  end if;
  return new;
end $$;

-- The one place that gives a gift its package. Forever also grants every premium feature of the gift type.
create or replace function public.apply_package(p_owner uuid, p_gift uuid, p_package text, p_free boolean) returns boolean
language plpgsql set search_path = public as $$
begin
  update gifts g set
    package = p_package,
    tier = case when p_package = 'lover' then 'days_15' else 'year' end,
    ask_plan = case when p_package = 'forever' and type = 'ask' then 'ultimate' else 'free' end,
    doll_plan = case when p_package = 'forever' and type = 'crochet' then 'duo' else 'free' end,
    free_unlocked_at = case when p_free then now() end,
    -- a draft gets its expiry from send_gift
    expires_at = case when status = 'sent'
      then greatest(unlock_at, now()) + tier_duration(case when p_package = 'lover' then 'days_15' else 'year' end)
      else expires_at end
    where id = p_gift and owner_id = p_owner and can_upgrade(g, p_package);
  return found;
end $$;
revoke all on function public.apply_package(uuid,uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.apply_package(uuid,uuid,text,boolean) to service_role;

create or replace function public.ask_checkout(p_owner uuid, p_gift uuid, p_plan text, p_baht int)
returns public.ask_orders language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if p_plan in ('pkg_lover','pkg_forever','pkg_forever_up') then
    perform 1 from gifts g where id=p_gift and owner_id=p_owner
      and can_upgrade(g, case when p_plan='pkg_lover' then 'lover' else 'forever' end)
      -- the difference is only for a Lover that was paid for
      and (p_plan='pkg_forever_up') = (package='lover' and free_unlocked_at is null)
      -- after the last moment only an order that is already open can be opened again, so a transfer is never stranded
      and (status='draft' or keep_until(g) > now() or exists (select from ask_orders o1 where o1.gift_id=g.id and o1.owner_id=p_owner
        and o1.plan=p_plan and o1.baht=p_baht and o1.paid_at is null and o1.created_at > now()-interval '24 hours')) for update;
  else
    perform 1 from gifts where id=p_gift and owner_id=p_owner
      and type=case when p_plan='snowglobe' then 'snowglobe' when p_plan in ('single','duo') then 'crochet' else 'ask' end
      and tier='free' and doll_plan='free' and status='draft' and ask_plan='free' for update;
  end if;
  if not found then return null; end if;
  select * into o from ask_orders where gift_id=p_gift and owner_id=p_owner
    and plan=p_plan and baht=p_baht and created_at > now()-interval '24 hours'
    order by created_at desc limit 1;
  if not found then
    insert into ask_orders(gift_id,owner_id,plan,baht) values(p_gift,p_owner,p_plan,p_baht) returning * into o;
  end if;
  return o;
end $$;

-- No expiry check from here on: whoever got a QR in time can hand in the slip for the order's full 24 hours.
create or replace function public.ask_begin_check(p_owner uuid, p_order uuid)
returns public.ask_orders language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  perform pg_advisory_xact_lock(hashtext(p_owner::text));
  if exists (select from ask_orders where owner_id=p_owner and last_attempt > now()-interval '10 seconds')
    then return null; end if;
  update ask_orders o1 set attempts=attempts+1,last_attempt=now()
    where o1.id=p_order and o1.owner_id=p_owner and paid_at is null
      and created_at>now()-interval '24 hours'
      and (attempts<6 or last_attempt<now()-interval '15 minutes')
      and exists (select 1 from gifts g where g.id=o1.gift_id and g.owner_id=p_owner
        and case when o1.plan in ('pkg_lover','pkg_forever','pkg_forever_up')
          then can_upgrade(g, case when o1.plan='pkg_lover' then 'lover' else 'forever' end)
            and (o1.plan<>'pkg_forever_up' or g.package='lover')
          else g.status='draft' and g.tier='free' and g.doll_plan='free' and g.ask_plan='free' and g.package='starter'
            and g.type=case when o1.plan='snowglobe' then 'snowglobe' when o1.plan in ('single','duo') then 'crochet' else 'ask' end end)
    returning * into o;
  return o;
end $$;

create or replace function public.ask_redeem(p_owner uuid, p_order uuid, p_hash text, p_transferred timestamptz)
returns boolean language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_transferred is null then return false; end if;
  select * into o from ask_orders where id=p_order and owner_id=p_owner for update;
  if not found or o.paid_at is not null or o.last_attempt is null or o.last_attempt < now()-interval '2 minutes'
    or p_transferred < date_trunc('minute',o.created_at) or p_transferred > now()+interval '1 minute'
    or p_transferred > o.created_at+interval '24 hours' then return false; end if;
  if o.plan in ('pkg_lover','pkg_forever','pkg_forever_up') then
    if o.plan='pkg_forever_up' and not exists (select from gifts where id=o.gift_id and package='lover') then return false; end if;
    if not apply_package(p_owner, o.gift_id, case when o.plan='pkg_lover' then 'lover' else 'forever' end, false) then return false; end if;
  else
    update gifts set
      ask_plan=case when type='ask' then o.plan else 'free' end,
      doll_plan=case when type='crochet' then o.plan else 'free' end,
      tier=case o.plan
        when 'snowglobe' then 'days_7'
        when 'single' then 'days_7'
        when 'duo' then 'days_15'
        when 'sweet' then 'days_7'
        when 'forever' then 'days_15'
        when 'ultimate' then 'month'
      end
      where id=o.gift_id and owner_id=p_owner and type=case when o.plan='snowglobe' then 'snowglobe' when o.plan in ('single','duo') then 'crochet' else 'ask' end
        and tier='free' and doll_plan='free' and status='draft' and ask_plan='free';
    if not found then return false; end if;
  end if;
  update ask_orders set paid_at=now(),transfer_hash=p_hash where id=p_order;
  return true;
exception when unique_violation then return false;
end $$;

create or replace function public.free_upgrade(p_owner uuid, p_gift uuid, p_package text) returns boolean
language plpgsql set search_path = public as $$
begin
  if p_package not in ('lover', 'forever') then return false; end if;
  if not exists (select 1 from site_settings where key = 'free_mode' and value = 'true'::jsonb) then return false; end if;
  if not exists (select from gifts g where id = p_gift and owner_id = p_owner and (status = 'draft' or keep_until(g) > now()))
    then return false; end if;
  return apply_package(p_owner, p_gift, p_package, true);
end $$;

-- Same body as 20261225000000_forever_extras.sql, plus 'keep_until' for the recipient's "link ended" page.
create or replace function public.peek_gift(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'type', type, 'sender_name', sender_name, 'recipient_name', recipient_name,
    'unlock_at', unlock_at, 'expires_at', expires_at,
    'locked', unlock_at > now(), 'expired', expires_at < now(), 'server_now', now(),
    'keep_until', keep_until(gifts),
    'extras', forever_extras(gifts) - 'effect' - 'item')
  from gifts where slug = p_slug and status = 'sent';
$$;
