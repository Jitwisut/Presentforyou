-- Local Supabase only: Darling, its second gift and what it costs to move on. Nothing here is committed.
begin;
create function pg_temp.pay(who uuid, o uuid, code text) returns boolean language plpgsql as $$
begin
  update ask_orders set last_attempt = now()-interval '1 minute' where owner_id = who and last_attempt is not null;
  if (ask_begin_check(who,o)).id is null then return false; end if;
  return ask_redeem(who,o,encode(sha256(code::bytea),'hex'),now());
end $$;
do $$
declare
  me uuid := gen_random_uuid(); g uuid; o uuid; r gifts; code text; kind text; pkg text;
  hidden jsonb := '{"kind":"doll","pick":"bear","note":"ลับ"}';
  picked jsonb;
begin
  picked := jsonb_build_object('box','wax','seal','A♥B','effect','petals','item',true,'second',hidden);
  insert into auth.users(id) values (me);
  perform set_config('request.jwt.claims', json_build_object('sub', me)::text, true), set_config('request.jwt.claim.sub', me::text, true);
  insert into site_settings(key,value) values('free_mode','false') on conflict (key) do update set value=excluded.value;

  -- a draft of every type but the countdown: 49 baht, 30 days, and the second gift reaches the recipient (only that)
  foreach kind in array array['bouquet','cake','card','crochet','photobooth','ask','jar','christmas','snowglobe','grow'] loop
    insert into gifts(owner_id,type,payload,extras) values (me,kind,case when kind='jar' then '{"letters":[]}'::jsonb else '{}' end,picked) returning id into g;
    assert not free_upgrade(me,g,'darling'), 'free mode is off';
    o := (ask_checkout(me,g,'pkg_darling',49)).id;
    assert o is not null and pg_temp.pay(me,o,kind||'1') and not pg_temp.pay(me,o,kind||'again'), kind;
    r := send_gift(g);
    assert r.status='sent' and r.package='darling' and r.tier='month' and r.expires_at=now()+interval '30 days', kind;
    assert r.ask_plan='free' and r.doll_plan='free' and r.free_unlocked_at is null, kind;
    assert peek_gift(r.slug)->'extras' = '{}', 'the envelope says nothing: '||kind;
    assert open_gift(r.slug)->'extras' = jsonb_build_object('second',hidden) and (open_gift(r.slug)->>'paid')::boolean, kind;

    -- on to Forever for the difference, never another price, and then everything reaches the recipient
    assert (ask_checkout(me,g,'pkg_forever',59)).id is null and (ask_checkout(me,g,'pkg_forever_up',20)).id is null
      and (ask_checkout(me,g,'pkg_lover',39)).id is null and (ask_checkout(me,g,'pkg_darling',49)).id is null, kind;
    o := (ask_checkout(me,g,'pkg_forever_from_darling',10)).id;
    assert o is not null and pg_temp.pay(me,o,kind||'2'), kind;
    select * into r from gifts where id=g;
    assert r.package='forever' and r.tier='year' and r.expires_at=now()+interval '365 days', kind;
    assert open_gift(r.slug)->'extras' = picked and not (peek_gift(r.slug)->'extras' ? 'second'), kind;
  end loop;

  -- nobody else gets the second gift out
  foreach pkg in array array['starter','lover'] loop
    insert into gifts(owner_id,type,status,sent_at,expires_at,package,tier,extras)
      values (me,'bouquet','sent',now(),now()+interval '1 day',pkg,case pkg when 'lover' then 'days_15' else 'free' end,picked) returning slug into code;
    assert open_gift(code)->>'extras' is null and peek_gift(code)->>'extras' is null, pkg;
  end loop;
  insert into gifts(owner_id,type,status,sent_at,expires_at,package,tier) values (me,'bouquet','sent',now(),now()+interval '1 day','darling','month') returning slug into code;
  assert open_gift(code)->'extras' = '{}', 'nothing hidden';

  -- not for a countdown, and not once sent
  insert into gifts(owner_id,type,payload,group_mode) values (me,'countdown','{"title":"x"}',true) returning id into g;
  assert (ask_checkout(me,g,'pkg_darling',49)).id is null;
  insert into gifts(owner_id,type) values (me,'bouquet') returning id into g;
  r := send_gift(g);
  assert (ask_checkout(me,g,'pkg_darling',49)).id is null and (ask_checkout(me,g,'pkg_lover',39)).id is not null;

  -- QR while it was a draft, then sent, then the slip: still honoured, and the same QR opens again
  insert into gifts(owner_id,type,extras) values (me,'bouquet',picked) returning id into g;
  o := (ask_checkout(me,g,'pkg_darling',49)).id;
  r := send_gift(g);
  assert r.package='starter' and (ask_checkout(me,g,'pkg_darling',49)).id = o and pg_temp.pay(me,o,'late slip');
  select * into r from gifts where id=g;
  assert r.package='darling' and r.expires_at=now()+interval '30 days' and open_gift(r.slug)->'extras' ? 'second';

  -- Lover does not buy Darling, a wrong price is refused, and the difference needs a paid Darling
  insert into gifts(owner_id,type) values (me,'cake') returning id into g;
  begin perform ask_checkout(me,g,'pkg_darling',39); assert false, 'price'; exception when check_violation then null; end;
  assert (ask_checkout(me,g,'pkg_forever_from_darling',10)).id is null;
  assert apply_package(me,g,'lover',false) and not apply_package(me,g,'darling',false);
  assert (ask_checkout(me,g,'pkg_forever_from_darling',10)).id is null and (ask_checkout(me,g,'pkg_forever_up',20)).id is not null;

  -- free mode: drafts only, Forever later costs the full price, and an unused one goes back to Starter
  update site_settings set value='true', updated_at=now() where key='free_mode';
  insert into gifts(owner_id,type,extras) values (me,'cake',picked) returning id into g;
  assert free_upgrade(me,g,'darling');
  assert (select package='darling' and tier='month' and free_unlocked_at is not null from gifts where id=g);
  assert (ask_checkout(me,g,'pkg_forever_from_darling',10)).id is null and (ask_checkout(me,g,'pkg_forever',59)).id is not null;
  update site_settings set value='false', updated_at=now()-interval '8 days' where key='free_mode';
  r := send_gift(g);
  assert r.status='draft' and r.package='starter' and r.extras=picked, 'content kept';
  update site_settings set value='true', updated_at=now() where key='free_mode';
  r := send_gift(g);
  assert r.status='sent' and not free_upgrade(me,g,'darling') and not free_upgrade(me,g,'nonsense') and free_upgrade(me,g,'lover');

  foreach code in array array['apply_package(uuid,uuid,text,boolean)','ask_checkout(uuid,uuid,text,int)','ask_begin_check(uuid,uuid)','ask_redeem(uuid,uuid,text,timestamptz)',
    'free_upgrade(uuid,uuid,text)','forever_extras(gifts)','can_upgrade(gifts,text)','order_package(text)','order_from(text)','package_tier(text)'] loop
    assert not has_function_privilege('anon','public.'||code,'execute') and not has_function_privilege('authenticated','public.'||code,'execute'), code;
  end loop;
end $$;
select 'PASS Darling and the second gift';
rollback;
