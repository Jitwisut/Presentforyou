-- Run against the LOCAL database only: everything is rolled back.
-- docker exec -i supabase_db_presentforyou psql -U postgres -v ON_ERROR_STOP=1 < scripts/countdown-test.sql
begin;
do $$
declare owner uuid := gen_random_uuid(); g public.gifts; j jsonb; txt text;
begin
  insert into auth.users(id, instance_id, aud, role) values (owner, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

  -- a countdown must be a group room
  begin
    insert into gifts(owner_id, type, payload, group_mode) values (owner, 'countdown', '{}', false);
    raise exception 'a countdown without a room was accepted';
  exception when check_violation then null; end;

  insert into gifts(owner_id, type, payload, sender_name, group_mode)
  values (owner, 'countdown', '{"title":"T","headline":"H","scene":1,"from":"Host","wish":"SECRET-HOST","shape":1,"color":2}', 'Host', true)
  returning * into g;

  -- draft: the invite exists, the room does not
  assert get_group(g.group_token) -> 'countdown' = 'null'::jsonb, 'draft leaks its room';
  assert countdown_room(g.slug) is null, 'draft room is open';

  update gifts set status = 'sent', unlock_at = now() + interval '1 hour', expires_at = now() + interval '2 hours' where id = g.id;
  assert add_contribution(g.group_token, 'Mind', 'SECRET-FRIEND', '{"kind":"firework","shape":2,"color":3}'), 'friend refused';

  -- before the time: names and colours, never a wish
  j := countdown_room(g.slug);
  assert jsonb_array_length(j -> 'lanterns') = 2 and j #>> '{lanterns,0,name}' = 'Host' and j #>> '{lanterns,1,color}' = '3', 'lanterns wrong: ' || j::text;
  txt := concat(j, get_group(g.group_token), peek_gift(g.slug), open_gift(g.slug));
  assert txt not like '%SECRET%', 'a wish leaked before the time';
  assert get_group(g.group_token) #>> '{countdown,slug}' = g.slug, 'invite does not lead to the room';
  assert (open_gift(g.slug) ->> 'locked')::boolean, 'opened early';
  assert (select opened_at is null from gifts where id = g.id), 'early visit counted as opened';

  -- after the time: everything is handed over, writing is closed, late visitors still get in
  -- (a trigger keeps the time of a sent gift fixed, so step around it to move the clock)
  update gifts set unlock_at = now() - interval '10 minutes' where id = g.id;
  assert (select unlock_at > now() from gifts where id = g.id), 'the time of a sent room can be moved';
  set local session_replication_role = replica;
  update gifts set unlock_at = now() - interval '10 minutes' where id = g.id;
  set local session_replication_role = origin;
  j := open_gift(g.slug);
  assert j #>> '{payload,wish}' = 'SECRET-HOST' and j #>> '{contributions,0,message}' = 'SECRET-FRIEND', 'wishes missing: ' || j::text;
  assert not add_contribution(g.group_token, 'Late', 'x', '{"kind":"firework"}'), 'writing after the time';
  assert countdown_room(g.slug) is not null, 'late visitor refused';

  set local session_replication_role = replica;
  update gifts set expires_at = now() - interval '1 second' where id = g.id;
  set local session_replication_role = origin;
  assert countdown_room(g.slug) is null, 'expired room is open';

  -- the new fields do not appear on other gifts
  insert into gifts(owner_id, type, payload, group_mode, status, unlock_at, expires_at)
  values (owner, 'card', '{}', true, 'sent', now() + interval '1 hour', now() + interval '2 hours') returning * into g;
  assert get_group(g.group_token) -> 'countdown' = 'null'::jsonb, 'card exposes its link to friends';
  assert countdown_room(g.slug) is null, 'card opened as a room';
  raise notice 'countdown: all checks passed';
end $$;
set local role anon;
select countdown_room('nope') is null as anon_can_call;
rollback;
