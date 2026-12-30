-- Local Supabase only. The test records are never committed.
-- Who is told, when, and only once.
begin;
do $$
declare
  sender uuid := gen_random_uuid(); guest uuid := gen_random_uuid(); lover uuid := gen_random_uuid();
  flower text; tree text; old_tree text; tree_id uuid; soon date := grow_today() + 7;
  p text := repeat('p', 87); a text := repeat('a', 22); r jsonb;
begin
  insert into auth.users(id, is_anonymous) values (sender, false), (guest, true), (lover, false);
  insert into gifts(owner_id,type,status,sent_at,expires_at,opened_at) values (sender,'bouquet','sent',now(),now()+interval '1 day',null) returning slug into flower;
  perform push_save('https://web.push.apple.com/sender', p, a, sender, null);
  perform push_save('https://web.push.apple.com/other', p, a, lover, null);

  -- opened: only when the gift says so, once, and to its sender alone
  assert not exists (select 1 from push_event(flower, 'opened')), 'nobody has opened it';
  assert not exists (select 1 from push_event('no-such-gift', 'opened')), 'unknown';
  perform open_gift(flower);
  assert (select array_agg(endpoint) from push_event(flower, 'opened')) = array['https://web.push.apple.com/sender'], 'sender hears';
  assert not exists (select 1 from push_event(flower, 'opened')), 'once';
  assert not exists (select 1 from push_event(flower, 'reply')), 'no reply yet';
  assert reply_to_gift(flower, '♥', '');
  assert (select count(*) from push_event(flower, 'reply')) = 1, 'reply';
  assert not exists (select 1 from push_event(flower, 'reply')), 'a handful of hearts is one word';
  assert not exists (select 1 from push_event(flower, 'anything')), 'unknown kind';

  -- turned off
  insert into gifts(owner_id,type,status,sent_at,expires_at,opened_at) values (sender,'cake','sent',now(),now()+interval '1 day',now()) returning slug into flower;
  update push_subscriptions set opened = false where user_id = sender;
  assert not exists (select 1 from push_event(flower, 'opened')), 'switched off';
  update push_subscriptions set opened = true where user_id = sender;

  -- a tree: the sender by account, the recipient by following the link without one
  insert into gifts(owner_id,type,tier,status,sent_at,expires_at) values (sender,'grow','month','sent',now(),now()+interval '9 days') returning slug, id into tree, tree_id;
  r := push_save('https://fcm.googleapis.com/fcm/send/recipient', p, a, null, tree);
  assert r->'trees' = jsonb_build_array(tree) and (r->>'water')::boolean, 'follows';
  assert (push_save('https://web.push.apple.com/sender', p, a, sender, tree))->'trees' = '[]', 'the sender is not also the recipient';
  assert not exists (select 1 from push_due_water()), 'not opened yet: nobody to water with';
  update gifts set opened_at = now() where id = tree_id;
  insert into grow_waterings(gift_id, day, role) values (tree_id, grow_today(), 'recipient');
  assert (select array_agg(endpoint || ' ' || slug || ' ' || trees) from push_due_water()) = array['https://web.push.apple.com/sender ' || tree || ' 1'], 'only the one who has not watered';
  assert not exists (select 1 from push_due_water()), 'once a day';
  delete from push_log where key like 'water:%';
  delete from grow_waterings where gift_id = tree_id;
  assert (select count(*) from push_due_water()) = 2, 'both';
  delete from push_log where key like 'water:%';
  insert into grow_waterings(gift_id, day, role) select tree_id, grow_today() - n, x from generate_series(1, 7) n, unnest(array['owner','recipient']) x;
  assert not exists (select 1 from push_due_water()), 'in bloom';
  insert into gifts(owner_id,type,tier,status,sent_at,expires_at,opened_at) values (sender,'grow','month','sent',now()-interval '9 days',now()-interval '1 minute',now()-interval '8 days') returning slug into old_tree;
  assert not exists (select 1 from push_due_water()), 'link has ended';

  -- special days: up to five, 7 days and 1 day before, once
  for i in 1..5 loop assert push_add_date(lover, 1, i), 'five fit'; end loop;
  assert not push_add_date(lover, 1, 6), 'no sixth';
  delete from push_dates where user_id = lover;
  assert push_add_date(lover, extract(month from soon)::int, extract(day from soon)::int);
  assert push_add_date(lover, extract(month from soon - 1)::int, extract(day from soon - 1)::int);
  assert (select array_agg(endpoint || ' ' || days) from push_due_dates()) = array['https://web.push.apple.com/other 7'], 'a week before';
  assert not exists (select 1 from push_due_dates()), 'once a day';
  begin
    insert into push_dates(user_id, month, day) values (lover, 4, 31);
    assert false, '31 April';
  exception when check_violation then null; end;

  -- a guest signs in on the same device: the device and the days follow
  perform push_save('https://web.push.apple.com/phone', p, a, guest, null);
  assert push_add_date(guest, 6, 1);
  perform push_save('https://web.push.apple.com/phone', p, a, sender, null);
  assert (select user_id from push_subscriptions where endpoint = 'https://web.push.apple.com/phone') = sender;
  assert exists (select 1 from push_dates where user_id = sender and month = 6) and not exists (select 1 from push_dates where user_id = guest);
  -- but a real account's days never move to somebody else who signs in there
  perform push_save('https://web.push.apple.com/phone', p, a, lover, null);
  assert exists (select 1 from push_dates where user_id = sender and month = 6), 'they stay';

  -- ten devices at most, the oldest go
  for i in 1..12 loop perform push_save('https://web.push.apple.com/many-' || i, p, a, guest, null); end loop;
  assert (select count(*) from push_subscriptions where user_id = guest) = 10, 'ten';

  -- the browser reaches none of it
  assert not exists (select 1 from unnest(array['push_keys','push_subscriptions','push_trees','push_dates','push_log']) t, unnest(array['anon','authenticated']) u
    where has_table_privilege(u, 'public.' || t, 'select') or has_table_privilege(u, 'public.' || t, 'insert')), 'tables';
  assert not exists (select 1 from pg_proc f, unnest(array['anon','authenticated']) u where f.pronamespace = 'public'::regnamespace and f.proname like 'push\_%' and has_function_privilege(u, f.oid, 'execute')), 'functions';
end $$;
rollback;
