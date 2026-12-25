-- What a paid package adds: no brand mark on the gift (open_gift reports 'paid') and a 1-year link for Forever.
-- Safe to run before the matching web release: the current site ignores 'paid', and prices do not change.
-- Gifts already sent keep the expiry they were sent with.

-- Run after 20261225000000_forever_extras.sql. Same body as there, plus 'paid'. Older per-product plans count as paid too.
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
    'type', g.type,
    'payload', case g.type when 'jar' then jar_visible(g.payload)
                           when 'grow' then grow_visible(g.payload, g.id)
                           else g.payload end,
    'grow', case when g.type = 'grow' then grow_state(g.id) end,
    'paid', g.tier <> 'free',
    'ask_plan', g.ask_plan, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'unlock_at', g.unlock_at, 'server_now', now(),
    'extras', forever_extras(g),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;

-- Same body as 20261219000000_packages.sql; Forever now stores tier 'year' instead of 'month'.
create or replace function public.ask_redeem(p_owner uuid, p_order uuid, p_hash text, p_transferred timestamptz)
returns boolean language plpgsql set search_path = public as $$
declare o public.ask_orders;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_transferred is null then return false; end if;
  select * into o from ask_orders where id=p_order and owner_id=p_owner;
  if not found or o.last_attempt is null or o.last_attempt < now()-interval '2 minutes'
    or p_transferred < date_trunc('minute',o.created_at) or p_transferred > now()+interval '1 minute'
    or p_transferred > o.created_at+interval '24 hours' then return false; end if;
  if o.plan in ('pkg_lover','pkg_forever') then
    -- Forever also grants every premium feature of the gift type (30 animals + duo, all book extras).
    update gifts set
      package = case when o.plan='pkg_lover' then 'lover' else 'forever' end,
      tier = case when o.plan='pkg_lover' then 'days_15' else 'year' end,
      ask_plan = case when o.plan='pkg_forever' and type='ask' then 'ultimate' else 'free' end,
      doll_plan = case when o.plan='pkg_forever' and type='crochet' then 'duo' else 'free' end
      where id=o.gift_id and owner_id=p_owner and status='draft'
        and tier='free' and package='starter' and doll_plan='free' and ask_plan='free';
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
  end if;
  if not found then return false; end if;
  update ask_orders set paid_at=now(),transfer_hash=p_hash where id=p_order;
  return true;
exception when unique_violation then return false;
end $$;

-- Same body as 20261222000000_free_mode.sql; Forever now stores tier 'year' instead of 'month'.
create or replace function public.free_upgrade(p_owner uuid, p_gift uuid, p_package text) returns boolean
language plpgsql set search_path = public as $$
begin
  if p_package not in ('lover', 'forever') then return false; end if;
  if not exists (select 1 from site_settings where key = 'free_mode' and value = 'true'::jsonb) then return false; end if;
  update gifts set
    package = p_package,
    tier = case when p_package = 'lover' then 'days_15' else 'year' end,
    ask_plan = case when p_package = 'forever' and type = 'ask' then 'ultimate' else 'free' end,
    doll_plan = case when p_package = 'forever' and type = 'crochet' then 'duo' else 'free' end,
    free_unlocked_at = now()
    where id = p_gift and owner_id = p_owner and status = 'draft'
      and tier = 'free' and package = 'starter' and doll_plan = 'free' and ask_plan = 'free';
  return found;
end $$;

-- Forever gifts that were paid for but not sent yet get the longer link too.
update public.gifts set tier = 'year'
  where package = 'forever' and tier = 'month' and status = 'draft' and free_unlocked_at is null;
