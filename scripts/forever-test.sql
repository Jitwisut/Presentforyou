-- Local Supabase only. The test records are never committed.
-- Extras reach the recipient of a Forever gift and nobody else, whichever way they are asked for.
begin;
do $$
declare
  sender uuid := gen_random_uuid();
  picked jsonb := '{"box":"wax","seal":"A♥B","effect":"petals","item":true}';
  r record;
  code text;
begin
  insert into auth.users(id) values (sender);
  for r in select * from (values
    ('bouquet','starter','free','free',null::interval), ('bouquet','lover','free','free',null), ('ask','starter','ultimate','free',null), ('crochet','starter','free','duo',null),
    ('bouquet','forever','free','free',null), ('bouquet','forever','free','free',interval '1 day')) t(kind, package, ask, doll, waits)
  loop
    insert into gifts(owner_id,type,tier,status,sent_at,expires_at,unlock_at,package,ask_plan,doll_plan,extras)
      values (sender,r.kind,'free','sent',now(),now()+interval '9 days',now()+r.waits,r.package,r.ask,r.doll,picked) returning slug into code;
    if r.package = 'forever' then
      -- the envelope shows the box only; the rest stays a surprise
      assert peek_gift(code)->'extras' = '{"box":"wax","seal":"A♥B"}', 'peek '||r::text;
      if r.waits is null then assert open_gift(code)->'extras' = picked, 'open '||r::text;
      else assert open_gift(code)->>'locked' = 'true' and not open_gift(code) ? 'extras', 'locked '||r::text; end if;
    else
      assert peek_gift(code)->>'extras' is null, 'peek '||r::text;
      assert open_gift(code)->>'extras' is null, 'open '||r::text;
    end if;
  end loop;

  insert into gifts(owner_id,type,status,sent_at,expires_at,package,extras) values (sender,'bouquet','sent',now(),now()+interval '9 days','forever','{}') returning slug into code;
  assert open_gift(code)->'extras' = '{}', 'Forever with nothing picked still says so: its pictures carry no mark';

  for r in select * from (values ('starter'),('forever')) t(package) loop
    insert into gifts(owner_id,type,payload,group_mode,status,sent_at,expires_at,unlock_at,package,extras)
      values (sender,'countdown','{"title":"x"}',true,'sent',now(),now()+interval '9 days',now()+interval '1 hour',r.package,picked) returning slug into code;
    assert (countdown_room(code)->>'extras' is null) = (r.package = 'starter'), 'room '||r.package;
  end loop;

  begin
    insert into gifts(owner_id,type,extras) values (sender,'bouquet','[]');
    assert false, 'a list is not extras';
  exception when check_violation then null; end;
  begin
    insert into gifts(owner_id,type,extras) select sender,'bouquet',jsonb_build_object('seal',string_agg(md5(i::text),'')) from generate_series(1,60) i;
    assert false, 'too much';
  exception when check_violation then null; end;
  assert not has_function_privilege('authenticated','public.forever_extras(public.gifts)','execute');
  assert not has_function_privilege('anon','public.forever_extras(public.gifts)','execute');
end $$;
rollback;
