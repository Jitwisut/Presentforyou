alter table public.gifts
  drop constraint gifts_type_check,
  add constraint gifts_type_check check (type in ('bouquet','cake','crochet','photobooth','ask','christmas','snowglobe'));

-- Owners can save drafts but only the payment RPC can grant this tier.
alter table public.gifts add constraint snowglobe_access check (
  type <> 'snowglobe' or (not group_mode and (status='draft' or tier='days_7'))
);

alter table public.ask_orders drop constraint ask_price,
  add constraint ask_price check ((plan,baht) in (('sweet',39),('forever',79),('ultimate',129),('single',39),('duo',59),('snowglobe',39)));

create or replace function public.ask_checkout(p_owner uuid, p_gift uuid, p_plan text, p_baht int)
returns public.ask_orders language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  perform 1 from gifts where id=p_gift and owner_id=p_owner and type=case when p_plan='snowglobe' then 'snowglobe' when p_plan in ('single','duo') then 'crochet' else 'ask' end and tier='free' and doll_plan='free'
    and status='draft' and ask_plan='free' for update;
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
        and g.type=case when o1.plan='snowglobe' then 'snowglobe' when o1.plan in ('single','duo') then 'crochet' else 'ask' end and g.tier='free' and g.doll_plan='free' and g.status='draft' and g.ask_plan='free')
    returning * into o;
  return o;
end $$;

create or replace function public.ask_redeem(p_owner uuid, p_order uuid, p_hash text, p_transferred timestamptz)
returns boolean language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_transferred is null then return false; end if;
  select * into o from ask_orders where id=p_order and owner_id=p_owner;
  if not found or o.last_attempt is null or o.last_attempt < now()-interval '2 minutes'
    or p_transferred < date_trunc('minute',o.created_at) or p_transferred > now()+interval '1 minute'
    or p_transferred > o.created_at+interval '24 hours' then return false; end if;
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
  update ask_orders set paid_at=now(),transfer_hash=p_hash where id=p_order;
  return true;
exception when unique_violation then return false;
end $$;

create or replace function public.ask_keep_expiry() returns trigger language plpgsql as $$
begin
  if (old.type in ('ask','snowglobe') or old.doll_plan <> 'free') and old.status='sent' then
    new.unlock_at:=old.unlock_at;
    new.expires_at:=old.expires_at;
  end if;
  return new;
end $$;
