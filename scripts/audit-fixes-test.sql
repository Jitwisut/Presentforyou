-- Local Supabase only. The database half of the fixes from the audit of 2027-01-01. Nothing here is committed.
begin;
do $$
declare
  me uuid := gen_random_uuid(); friend uuid := gen_random_uuid(); guest uuid := gen_random_uuid(); other uuid := gen_random_uuid();
  g uuid; g2 uuid; r gifts; token text; entry uuid; due text[]; n int; failed text;
  base text := 'https://db.test/storage/v1/object/public/gift-media/';
  mine text; theirs text; voice text; moved text; victim text; cover text; victim_cover text; shared text; thumb text; slug_v text;
begin
  insert into auth.users(id) values (me), (friend), (other);
  insert into auth.users(id, is_anonymous) values (guest, true);
  perform set_config('request.jwt.claims', json_build_object('sub', me)::text, true), set_config('request.jwt.claim.sub', me::text, true);

  -- 1. a free Forever doll with a special animal and a partner, sent too late: back to Starter and a package can be bought
  insert into site_settings(key,value) values('free_mode','true') on conflict (key) do update set value=excluded.value;
  insert into gifts(owner_id,type,payload) values (me,'crochet','{"animal":"bear"}') returning id into g;
  assert free_upgrade(me,g,'forever');
  update gifts set payload='{"animal":"fox","color":"#EF8654","accent":"#FFF3D9","partner":"lion","name":"kept"}' where id=g;
  update site_settings set value='false', updated_at=now()-interval '8 days' where key='free_mode';
  r := send_gift(g);
  assert r.status='draft' and r.package='starter' and r.doll_plan='free', 'doll stuck';
  assert r.payload->>'animal'='bear' and r.payload->>'color'='#D9A877' and not r.payload ? 'partner' and r.payload->>'name'='kept', r.payload::text;
  assert (ask_checkout(me,g,'pkg_forever',59)).id is not null, 'no checkout';
  -- a free animal keeps its own colour
  assert starter_doll('{"animal":"cat","color":"#111111","partner":"bear"}') = '{"animal":"cat","color":"#111111"}', 'free animal changed';
  delete from gifts where id=g;

  -- 2. files of a deleted gift
  mine := me||'/'||gen_random_uuid()||'.jpg'; voice := me||'/'||gen_random_uuid()||'.webm'; shared := me||'/'||gen_random_uuid()||'.jpg';
  theirs := friend||'/'||gen_random_uuid()||'.jpg'; moved := guest||'/'||gen_random_uuid()||'.jpg'; victim := other||'/'||gen_random_uuid()||'.jpg';
  insert into gifts(owner_id,type,group_mode,payload) values (me,'photobooth',true,
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_object('photo',base||mine), jsonb_build_object('photo',null), jsonb_build_object('photo',base||shared), jsonb_build_object('photo',base||moved)),
      'media', jsonb_build_object('voice',base||voice))) returning id, slug, group_token into g, slug_v, token;
  cover := me||'/cover-'||slug_v||'-1700000000000.jpg';
  insert into storage.objects(bucket_id,name) select 'gift-media', unnest(array[mine,voice,shared,theirs,moved,victim,cover]);

  -- 3. a friend's photo has to be a real file of ours
  assert claim_slot(token,'x',1,'https://db.test/storage/v1/object/public/gift-media/a.jpg')='bad_photo', 'made-up file';
  assert claim_slot(token,'x',1,base||friend||'/'||gen_random_uuid()||'.jpg')='bad_photo', 'missing file';
  assert claim_slot(token,'x',1,'https://evil.test/?/storage/v1/object/public/gift-media/'||theirs)='bad_photo', 'path in a query';
  assert not add_contribution(token,'x','',jsonb_build_object('slot',1,'photo','https://evil.test/a.jpg')), 'side door';
  assert claim_slot(token,'x',1,base||theirs)='ok', 'real friend refused';

  -- a copy shares one file; somebody else's gift is live with its own photo and cover
  insert into gifts(owner_id,type,payload) values (me,'bouquet', jsonb_build_object('media', jsonb_build_object('photos', jsonb_build_array(base||shared)))) returning id into g2;
  perform set_config('request.jwt.claims', json_build_object('sub', other)::text, true), set_config('request.jwt.claim.sub', other::text, true);
  insert into gifts(owner_id,type,payload) values (other,'bouquet', jsonb_build_object('photo',base||victim)) returning slug into slug_v;
  victim_cover := other||'/cover-'||slug_v||'-1700000000000.jpg';
  insert into storage.objects(bucket_id,name) values ('gift-media',victim_cover);
  perform set_config('request.jwt.claims', json_build_object('sub', me)::text, true), set_config('request.jwt.claim.sub', me::text, true);
  update gifts set payload = payload || jsonb_build_object('x', jsonb_build_array(base||victim, base||victim_cover)) where id=g;

  delete from gifts where id=g;
  select array_agg(d) into due from media_cleanup_due(1000) d;
  assert due @> array[mine,voice,theirs,moved,cover] and cardinality(due)=5, 'wrong files: '||due::text;
  perform finish_media_cleanup(due);
  select count(*) into n from media_cleanup; assert n=0, 'queue not empty';
  delete from gifts where id=g2;
  select array_agg(d) into due from media_cleanup_due(1000) d;
  assert due = array[shared], 'the last gift using a file frees it';
  assert not has_function_privilege('authenticated','public.media_cleanup_due(int)','execute') and not has_function_privilege('anon','public.finish_media_cleanup(text[])','execute')
    and not has_function_privilege('authenticated','public.starter_doll(jsonb)','execute') and not has_table_privilege('authenticated','public.media_cleanup','select')
    and has_function_privilege('service_role','public.media_cleanup_due(int)','execute'), 'privileges';

  -- 4. three throwaway accounts no longer hide a cake, but the owner sees the reports
  insert into gifts(owner_id,type) values (me,'cake') returning id into g;
  thumb := me||'/'||gen_random_uuid()||'.png';
  insert into storage.objects(bucket_id,name) values ('gift-media',thumb);
  entry := showcase_publish(g,'cake',thumb);
  foreach g2 in array array[friend,guest,other] loop
    perform set_config('request.jwt.claims', json_build_object('sub', g2)::text, true), set_config('request.jwt.claim.sub', g2::text, true);
    assert showcase_report(entry) and showcase_report(entry);
  end loop;
  assert (select reports=3 and not hidden from cake_showcase where id=entry), 'reports';

  -- 5. limits: 40 new gifts an hour for one account, also in one statement; the server itself is not limited
  insert into gifts(owner_id,type) select other,'bouquet' from generate_series(1,39);
  begin
    insert into gifts(owner_id,type) select other,'bouquet' from generate_series(1,2);
  exception when others then failed := sqlerrm; end;
  assert failed='gift_limit', 'no gift limit';
  perform set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
  insert into gifts(owner_id,type) values (other,'bouquet');
  -- moving a full guest account over still works
  insert into gifts(owner_id,type) select guest,'bouquet' from generate_series(1,45);
  assert merge_guest_account(guest,other)=45, 'merge';
end $$;

-- uploads, as the storage policy sees them
do $$
declare u uuid := gen_random_uuid(); blocked boolean := false;
begin
  insert into auth.users(id) values (u);
  perform set_config('request.jwt.claims', json_build_object('sub', u)::text, true), set_config('request.jwt.claim.sub', u::text, true);
  insert into storage.objects(bucket_id,name) select 'gift-media', u||'/'||n||'.jpg' from generate_series(1,119) n;
  set local role authenticated;
  insert into storage.objects(bucket_id,name) values ('gift-media', u||'/a.jpg');
  begin
    insert into storage.objects(bucket_id,name) values ('gift-media', u||'/b.jpg');
  exception when insufficient_privilege then blocked := true; end;
  reset role;
  assert blocked, 'no upload limit';
end $$;
select 'PASS audit fixes';
rollback;
