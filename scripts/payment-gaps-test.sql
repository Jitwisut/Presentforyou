-- Local Supabase only. A free package on a draft ends 7 days after free mode is turned off. Nothing here is committed.
begin;
do $$
declare
  me uuid := gen_random_uuid(); g uuid; r gifts; kind text;
begin
  insert into auth.users(id) values (me);
  perform set_config('request.jwt.claims', json_build_object('sub', me)::text, true), set_config('request.jwt.claim.sub', me::text, true);
  assert auth.uid() = me;
  insert into site_settings(key,value) values('free_mode','true') on conflict (key) do update set value=excluded.value;
  assert free_drafts_end() is null, 'no deadline while free mode is on';

  foreach kind in array array['bouquet','ask','crochet'] loop
    -- free mode on, and off for less than 7 days: the draft is sent with its package
    update site_settings set value='true', updated_at=now()-interval '90 days' where key='free_mode';
    insert into gifts(owner_id,type,payload) values (me,kind,'{"note":"kept"}') returning id into g;
    assert free_upgrade(me,g,'forever');
    update site_settings set value='false', updated_at=now()-interval '6 days 23 hours' where key='free_mode';
    r := send_gift(g);
    assert r.status='sent' and r.package='forever' and r.expires_at = now()+interval '365 days', kind;
    -- a sent gift never loses its package
    update site_settings set updated_at=now()-interval '30 days' where key='free_mode';
    r := send_gift(g);
    assert r.status='sent' and r.package='forever' and r.tier='year', kind;

    -- too late: not sent, back to Starter, content kept, and a package can be bought for it
    update site_settings set value='true' where key='free_mode';
    insert into gifts(owner_id,type,payload) values (me,kind,'{"note":"kept"}') returning id into g;
    assert free_upgrade(me,g,'forever');
    update site_settings set value='false', updated_at=now()-interval '7 days' where key='free_mode';
    r := send_gift(g);
    assert r.status='draft' and r.slug is not null and r.sent_at is null and r.expires_at is null, kind;
    assert r.package='starter' and r.tier='free' and r.ask_plan='free' and r.doll_plan='free' and r.free_unlocked_at is null, kind;
    assert r.payload->>'note'='kept', kind;
    assert (ask_checkout(me,g,'pkg_lover',39)).id is not null and not free_upgrade(me,g,'lover'), kind;
    r := send_gift(g);
    assert r.status='sent' and r.expires_at = now()+interval '1 hour', kind;
  end loop;

  -- a package that was paid for has no deadline
  insert into gifts(owner_id,type) values (me,'bouquet') returning id into g;
  assert apply_package(me,g,'lover',false);
  r := send_gift(g);
  assert r.status='sent' and r.package='lover';

  assert not has_function_privilege('anon','public.free_drafts_end()','execute') and not has_function_privilege('authenticated','public.free_drafts_end()','execute');
end $$;
select 'PASS free packages on drafts end';
rollback;
