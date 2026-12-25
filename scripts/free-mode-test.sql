-- Local Supabase only. The flag and test records are never committed.
begin;
do $$
declare
  sender uuid := gen_random_uuid();
  draft uuid;
begin
  insert into auth.users(id) values (sender);
  insert into gifts(owner_id,type) values(sender,'crochet') returning id into draft;
  insert into site_settings(key,value) values('free_mode','false')
    on conflict (key) do update set value=excluded.value;
  assert not free_upgrade(sender,draft,'forever');
  update site_settings set value='true' where key='free_mode';
  assert not free_upgrade(gen_random_uuid(),draft,'forever');
  assert not free_upgrade(sender,draft,'starter');
  assert free_upgrade(sender,draft,'forever');
  assert not free_upgrade(sender,draft,'lover');
  assert exists (select from gifts where id=draft and package='forever' and tier='year' and doll_plan='duo' and free_unlocked_at is not null);
  assert not exists (select from ask_orders where gift_id=draft);
  assert not has_function_privilege('authenticated','public.free_upgrade(uuid,uuid,text)','execute');
end $$;
rollback;
