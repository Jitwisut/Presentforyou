-- Darling, 49 baht: Lover plus a second gift hidden after the first one, and a 30-day link. Forever has the second gift too.
-- Safe to run before the matching web release: the current site does not sell Darling. Safe to run twice.
-- Run after 20261230000000_payment_gaps.sql. Running 20261226000000_keep_gift.sql again later undoes this: run this file again after it.

do $$
begin
  if to_regprocedure('public.apply_package(uuid,uuid,text,boolean)') is null or to_regprocedure('public.free_drafts_end()') is null then
    raise exception 'run 20261226000000_keep_gift.sql and 20261230000000_payment_gaps.sql first';
  end if;
end $$;

alter table public.gifts drop constraint if exists gifts_package_check;
alter table public.gifts add constraint gifts_package_check check (package in ('starter','lover','darling','forever'));

-- Darling -> Forever is 10 baht and has its own order id, like Lover -> Forever.
alter table public.ask_orders drop constraint ask_price,
  add constraint ask_price check ((plan,baht) in (
    ('sweet',39),('forever',79),('ultimate',129),('single',39),('duo',59),('snowglobe',39),
    ('pkg_lover',39),('pkg_darling',49),('pkg_forever',59),('pkg_forever_up',20),('pkg_forever_from_darling',10)));

-- What each package order gives, and the package a gift must already have been paid for (null = none).
create or replace function public.order_package(p_plan text) returns text
language sql immutable set search_path = public as $$
  select case p_plan when 'pkg_lover' then 'lover' when 'pkg_darling' then 'darling'
    when 'pkg_forever' then 'forever' when 'pkg_forever_up' then 'forever' when 'pkg_forever_from_darling' then 'forever' end;
$$;
create or replace function public.order_from(p_plan text) returns text
language sql immutable set search_path = public as $$
  select case p_plan when 'pkg_forever_up' then 'lover' when 'pkg_forever_from_darling' then 'darling' end;
$$;
create or replace function public.package_tier(p_package text) returns text
language sql immutable set search_path = public as $$
  select case p_package when 'lover' then 'days_15' when 'darling' then 'month' when 'forever' then 'year' end;
$$;
revoke all on function public.order_package(text), public.order_from(text), public.package_tier(text) from public, anon, authenticated;
grant execute on function public.order_package(text), public.order_from(text), public.package_tier(text) to service_role;

-- A countdown has no first gift to finish, so it has no Darling. That Darling is only offered before sending is checked at checkout,
-- not here: whoever paid while the gift was a draft and then sent it still gets what the slip paid for.
create or replace function public.can_upgrade(g public.gifts, p_package text) returns boolean
language sql immutable set search_path = public as $$
  select g.doll_plan = 'free' and g.ask_plan = 'free' and case p_package
    when 'lover' then g.package = 'starter' and g.tier = 'free'
    when 'darling' then g.package = 'starter' and g.tier = 'free' and g.type <> 'countdown'
    when 'forever' then g.package in ('lover','darling') or (g.package = 'starter' and g.tier = 'free')
    else false end;
$$;

create or replace function public.apply_package(p_owner uuid, p_gift uuid, p_package text, p_free boolean) returns boolean
language plpgsql set search_path = public as $$
begin
  update gifts g set
    package = p_package,
    tier = package_tier(p_package),
    ask_plan = case when p_package = 'forever' and type = 'ask' then 'ultimate' else 'free' end,
    doll_plan = case when p_package = 'forever' and type = 'crochet' then 'duo' else 'free' end,
    free_unlocked_at = case when p_free then now() end,
    -- a draft gets its expiry from send_gift
    expires_at = case when status = 'sent' then greatest(unlock_at, now()) + tier_duration(package_tier(p_package)) else expires_at end
    where id = p_gift and owner_id = p_owner and can_upgrade(g, p_package);
  return found;
end $$;

-- The three below: same bodies as 20261226000000_keep_gift.sql, with the package read from the order id.
create or replace function public.ask_checkout(p_owner uuid, p_gift uuid, p_plan text, p_baht int)
returns public.ask_orders language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if order_package(p_plan) is not null then
    perform 1 from gifts g where id=p_gift and owner_id=p_owner
      and can_upgrade(g, order_package(p_plan))
      -- the difference is only for a package that was paid for, and that gift never pays the full price again
      and order_from(p_plan) is not distinct from (case when package in ('lover','darling') and free_unlocked_at is null then package end)
      -- after the last moment (for Darling: once sent) only an order that is already open can be opened again, so a transfer is never stranded
      and (status='draft' or (p_plan <> 'pkg_darling' and keep_until(g) > now()) or exists (select from ask_orders o1 where o1.gift_id=g.id and o1.owner_id=p_owner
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
        and case when order_package(o1.plan) is not null
          then can_upgrade(g, order_package(o1.plan)) and (order_from(o1.plan) is null or g.package=order_from(o1.plan))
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
  if order_package(o.plan) is not null then
    if order_from(o.plan) is not null and not exists (select from gifts where id=o.gift_id and package=order_from(o.plan)) then return false; end if;
    if not apply_package(p_owner, o.gift_id, order_package(o.plan), false) then return false; end if;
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
  if package_tier(p_package) is null then return false; end if;
  if not exists (select 1 from site_settings where key = 'free_mode' and value = 'true'::jsonb) then return false; end if;
  if not exists (select from gifts g where id = p_gift and owner_id = p_owner and (status = 'draft' or (p_package <> 'darling' and keep_until(g) > now())))
    then return false; end if;
  return apply_package(p_owner, p_gift, p_package, true);
end $$;

-- Forever returns every extra it carries; Darling only the second gift. Everything else returns null.
create or replace function public.forever_extras(g public.gifts) returns jsonb
language sql immutable set search_path = public as $$
  select case g.package when 'forever' then g.extras
    when 'darling' then case when g.extras ? 'second' then jsonb_build_object('second', g.extras->'second') else '{}'::jsonb end end;
$$;

-- Same body as 20261226000000_keep_gift.sql; the envelope does not say that a second gift is coming.
create or replace function public.peek_gift(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'type', type, 'sender_name', sender_name, 'recipient_name', recipient_name,
    'unlock_at', unlock_at, 'expires_at', expires_at,
    'locked', unlock_at > now(), 'expired', expires_at < now(), 'server_now', now(),
    'keep_until', keep_until(gifts),
    'extras', forever_extras(gifts) - 'effect' - 'item' - 'second')
  from gifts where slug = p_slug and status = 'sent';
$$;
