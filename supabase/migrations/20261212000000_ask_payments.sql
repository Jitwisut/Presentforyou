-- Gift owners only have column grants on editable gift fields, never ask_plan or tier.
alter table public.gifts add column ask_plan text not null default 'free'
  check (ask_plan = 'free' or (type = 'ask' and ask_plan in ('sweet','forever','ultimate')));

-- Private checkout ledger. Keep redeemed references even after a gift is deleted.
create table public.ask_orders (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid references public.gifts(id) on delete set null,
  owner_id uuid not null,
  plan text not null,
  baht int not null,
  created_at timestamptz not null default now(),
  last_attempt timestamptz,
  attempts int not null default 0,
  paid_at timestamptz,
  transfer_hash text unique,
  constraint ask_price check ((plan,baht) in (('sweet',39),('forever',79),('ultimate',129))),
  constraint ask_payment check ((paid_at is null) = (transfer_hash is null))
);
create index ask_orders_lookup on public.ask_orders(gift_id,plan,created_at desc);
create index ask_orders_attempts on public.ask_orders(owner_id,last_attempt);
create unique index ask_orders_one_payment on public.ask_orders(gift_id) where paid_at is not null;
alter table public.ask_orders enable row level security;
revoke all on public.ask_orders from public, anon, authenticated;
grant select, insert, update on public.ask_orders to service_role;

-- Reuse the same checkout time on refresh. Only the Next server calls these RPCs.
create function public.ask_checkout(p_owner uuid, p_gift uuid, p_plan text, p_baht int)
returns public.ask_orders language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  perform 1 from gifts where id=p_gift and owner_id=p_owner and type='ask'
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

create function public.ask_begin_check(p_owner uuid, p_order uuid)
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
        and g.type='ask' and g.status='draft' and g.ask_plan='free')
    returning * into o;
  return o;
end $$;

-- The unique reference and entitlement change commit together, including under concurrent requests.
create function public.ask_redeem(p_owner uuid, p_order uuid, p_hash text, p_transferred timestamptz)
returns boolean language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_transferred is null then return false; end if;
  select * into o from ask_orders where id=p_order and owner_id=p_owner;
  if not found or o.last_attempt is null or o.last_attempt < now()-interval '2 minutes'
    or p_transferred < date_trunc('minute',o.created_at) or p_transferred > now()+interval '1 minute'
    or p_transferred > o.created_at+interval '24 hours' then return false; end if;
  update gifts set ask_plan=o.plan, tier=case when o.plan='sweet' then 'month' else 'year' end
    where id=o.gift_id and owner_id=p_owner and type='ask' and status='draft' and ask_plan='free';
  if not found then return false; end if;
  update ask_orders set paid_at=now(),transfer_hash=p_hash where id=p_order;
  return true;
exception when unique_violation then return false;
end $$;

revoke all on function public.ask_checkout(uuid,uuid,text,int), public.ask_begin_check(uuid,uuid),
  public.ask_redeem(uuid,uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.ask_checkout(uuid,uuid,text,int), public.ask_begin_check(uuid,uuid),
  public.ask_redeem(uuid,uuid,text,timestamptz) to service_role;

-- A paid link has one lifetime. A second send must not reset its clock.
create function public.ask_keep_expiry() returns trigger language plpgsql as $$
begin
  if old.type='ask' and old.status='sent' then
    new.unlock_at:=old.unlock_at;
    new.expires_at:=old.expires_at;
  end if;
  return new;
end $$;
create trigger ask_keep_expiry before update of unlock_at,expires_at on public.gifts
  for each row execute function public.ask_keep_expiry();

-- Expose the trusted entitlement outside the owner-editable JSON. Never expose order data.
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
    'type', g.type, 'payload', g.payload, 'ask_plan', g.ask_plan, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'unlock_at', g.unlock_at, 'server_now', now(),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;
