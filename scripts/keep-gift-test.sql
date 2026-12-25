-- Local Supabase only: upgrading a gift that was already sent. Nothing here is committed.
begin;
create function pg_temp.sent(who uuid, kind text, unlocks interval, ends interval, pkg text default 'starter', body jsonb default '{}') returns uuid language sql as $$
  insert into gifts(owner_id,type,payload,status,sent_at,unlock_at,expires_at,package,tier,group_mode)
    values (who,kind,body,'sent',now(),now()+unlocks,now()+ends,pkg,case pkg when 'lover' then 'days_15' else 'free' end,kind='countdown') returning id;
$$;
-- pays an order the way the API does; the 10-second limit is moved out of the way
create function pg_temp.pay(who uuid, o uuid, code text) returns boolean language plpgsql as $$
begin
  update ask_orders set last_attempt = now()-interval '1 minute' where owner_id = who and last_attempt is not null;
  if (ask_begin_check(who,o)).id is null then return false; end if;
  return ask_redeem(who,o,encode(sha256(code::bytea),'hex'),now());
end $$;
do $$
declare
  me uuid := gen_random_uuid(); other uuid := gen_random_uuid();
  g uuid; o uuid; o2 uuid; r gifts; code text; kind text;
begin
  insert into auth.users(id) values (me),(other);
  insert into site_settings(key,value) values('free_mode','false') on conflict (key) do update set value=excluded.value;

  -- every Starter type, opened by the recipient, to Lover and to Forever
  foreach kind in array array['bouquet','cake','card','crochet','photobooth','ask','jar','christmas','countdown'] loop
    g := pg_temp.sent(me,kind,'-30 min','30 min',body => case when kind='jar' then '{"letters":[]}'::jsonb else '{}' end);
    update gifts set opened_at = now() where id = g;
    o := (ask_checkout(me,g,'pkg_lover',39)).id;
    assert o is not null and pg_temp.pay(me,o,kind||'1'), kind;
    select * into r from gifts where id = g;
    assert r.package='lover' and r.tier='days_15' and r.expires_at = now()+interval '15 days' and r.unlock_at = now()-interval '30 min', kind;
    assert not pg_temp.pay(me,o,kind||'again'), 'a paid order cannot be used twice';
    -- a paid Lover goes on for the difference, never the full price
    assert (ask_checkout(me,g,'pkg_forever',59)).id is null and (ask_checkout(me,g,'pkg_lover',39)).id is null;
    o := (ask_checkout(me,g,'pkg_forever_up',20)).id;
    assert o is not null and not pg_temp.pay(me,o,kind||'1'), 'one slip pays once';
    assert (select package from gifts where id=g) = 'lover', 'a refused slip changes nothing';
    assert pg_temp.pay(me,o,kind||'2'), kind;
    select * into r from gifts where id = g;
    assert r.package='forever' and r.tier='year' and r.expires_at = now()+interval '365 days' and r.free_unlocked_at is null, kind;
    assert (r.ask_plan='ultimate') = (kind='ask') and (r.doll_plan='duo') = (kind='crochet'), kind;
    assert keep_until(r) is null and (ask_checkout(me,g,'pkg_forever_up',20)).id is null;
  end loop;

  -- a gift that has not reached its opening time counts from that time
  g := pg_temp.sent(me,'cake','3 days','3 days 1 hour');
  o := (ask_checkout(me,g,'pkg_forever',59)).id;
  assert pg_temp.pay(me,o,'later');
  assert (select expires_at from gifts where id=g) = now()+interval '368 days';

  -- a jar keeps its locked letters
  g := pg_temp.sent(me,'jar','-1 min','59 min',body => jsonb_build_object('letters',jsonb_build_array(jsonb_build_object('unlockAt',now()+interval '30 min'))));
  assert pg_temp.pay(me,(ask_checkout(me,g,'pkg_lover',39)).id,'jar');
  assert (select payload->'letters'->0->>'unlockAt' from gifts where id=g) is not null;

  -- after the link ended: 7 days to bring the same link back
  g := pg_temp.sent(me,'bouquet','-7 days','-6 days 23 hours') ;
  select slug into code from gifts where id = g;
  assert (peek_gift(code)->>'expired')::boolean and (peek_gift(code)->>'keep_until')::timestamptz > now();
  assert (ask_checkout(other,g,'pkg_lover',39)).id is null, 'only the sender';
  o := (ask_checkout(me,g,'pkg_forever',59)).id;
  assert o is not null;
  -- QR in time, slip after the 7 days, and the gift became Lover in between: still honoured
  o2 := (ask_checkout(me,g,'pkg_lover',39)).id;
  assert pg_temp.pay(me,o2,'slow1');
  update gifts set tier='month', expires_at = now()-interval '8 days' where id = g; -- another tier, or the clock would not move
  assert (ask_checkout(me,g,'pkg_forever_up',20)).id is null, 'too late for a new order';
  assert pg_temp.pay(me,o,'slow2');
  assert not (peek_gift(code)->>'expired')::boolean and peek_gift(code)->>'keep_until' is null;
  g := pg_temp.sent(me,'bouquet','-9 days','-8 days');
  assert (ask_checkout(me,g,'pkg_lover',39)).id is null and (ask_checkout(me,g,'pkg_forever',59)).id is null;

  -- QR in time, page closed, 7 days over: the same order opens again, but only that one
  g := pg_temp.sent(me,'cake','-7 days','-6 days 23 hours');
  o := (ask_checkout(me,g,'pkg_lover',39)).id;
  update gifts set tier='days_7', expires_at = now()-interval '8 days' where id = g;
  update gifts set tier='free' where id = g;
  assert keep_until((select x from gifts x where id=g)) < now();
  assert (ask_checkout(me,g,'pkg_lover',39)).id = o and (ask_checkout(me,g,'pkg_forever',59)).id is null;
  assert (ask_checkout(other,g,'pkg_lover',39)).id is null;
  assert pg_temp.pay(me,o,'reopened');
  g := pg_temp.sent(me,'cake','-7 days','-6 days 23 hours');
  o := (ask_checkout(me,g,'pkg_lover',39)).id;
  update ask_orders set created_at = now()-interval '25 hours' where id = o;
  update gifts set tier='days_7', expires_at = now()-interval '8 days' where id = g;
  update gifts set tier='free' where id = g;
  assert (ask_checkout(me,g,'pkg_lover',39)).id is null, 'an old order stays closed';

  -- the difference is not for Starter, and wrong prices are refused
  g := pg_temp.sent(me,'bouquet','-1 min','59 min');
  assert (ask_checkout(me,g,'pkg_forever_up',20)).id is null;
  begin perform ask_checkout(me,g,'pkg_forever',20); assert false, 'price'; exception when check_violation then null; end;
  -- legacy plans still only for drafts
  g := pg_temp.sent(me,'ask','-1 min','59 min');
  assert (ask_checkout(me,g,'sweet',39)).id is null;

  -- free mode: same rules, and a Lover from free mode pays the full Forever price later
  assert not free_upgrade(me,g,'lover');
  update site_settings set value='true' where key='free_mode';
  assert not free_upgrade(other,g,'lover');
  assert free_upgrade(me,g,'lover');
  select * into r from gifts where id=g;
  assert r.free_unlocked_at is not null and r.expires_at = now()+interval '15 days';
  assert (ask_checkout(me,g,'pkg_forever_up',20)).id is null;
  assert pg_temp.pay(me,(ask_checkout(me,g,'pkg_forever',59)).id,'full');
  assert (select free_unlocked_at is null and package='forever' from gifts where id=g);
  assert not free_upgrade(me,g,'forever') and not free_upgrade(me,g,'lover');
  g := pg_temp.sent(me,'bouquet','-9 days','-8 days');
  assert not free_upgrade(me,g,'forever'), 'too late in free mode as well';

  -- drafts work as before
  insert into gifts(owner_id,type) values (me,'bouquet') returning id into g;
  assert free_upgrade(me,g,'forever');
  assert (select expires_at is null and tier='year' from gifts where id=g);

  -- a sender cannot move the clock or the package
  g := pg_temp.sent(me,'cake','-1 min','59 min');
  update gifts set expires_at = now()+interval '99 days', unlock_at = now()+interval '9 days' where id = g;
  assert (select expires_at = now()+interval '59 min' and unlock_at = now()-interval '1 min' from gifts where id=g);
  assert not has_column_privilege('authenticated','gifts','tier','update') and not has_column_privilege('authenticated','gifts','expires_at','update')
    and not has_column_privilege('authenticated','gifts','package','update');
  foreach code in array array['apply_package(uuid,uuid,text,boolean)','ask_checkout(uuid,uuid,text,int)','ask_begin_check(uuid,uuid)',
    'ask_redeem(uuid,uuid,text,timestamptz)','free_upgrade(uuid,uuid,text)','keep_until(gifts)'] loop
    assert not has_function_privilege('anon','public.'||code,'execute') and not has_function_privilege('authenticated','public.'||code,'execute'), code;
    assert has_function_privilege('service_role','public.'||code,'execute'), code;
  end loop;
  assert has_function_privilege('anon','public.peek_gift(text)','execute');
end $$;
select 'PASS keep a sent gift';
rollback;
