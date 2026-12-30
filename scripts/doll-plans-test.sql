-- Local test DB only. Create the test user inside this transaction.
begin;
do $$
declare
  owner uuid := gen_random_uuid();
  g gifts;
  o ask_orders;
  item record;
begin
  insert into auth.users(id) values (owner);
  perform set_config('request.jwt.claim.sub',owner::text,true);
  for item in select * from (values
    ('crochet','single',39,7), ('crochet','duo',59,15),
    ('ask','sweet',39,7), ('ask','forever',79,15), ('ask','ultimate',129,30)
  ) as plans(kind,plan,price,days) loop
    insert into gifts(owner_id,type,payload) values(owner,item.kind,'{"animal":"bear"}') returning * into g;
    if item.kind='crochet' then
      begin
        update gifts set payload='{"animal":"fox"}' where id=g.id;
        raise exception 'unpaid draft accepted special';
      exception when check_violation then null;
      end;
      assert (ask_checkout(owner,g.id,'sweet',39)).id is null;
    end if;
    o:=ask_checkout(owner,g.id,item.plan,item.price);
    assert o.id is not null;
    assert (ask_begin_check(owner,o.id)).id=o.id;
    assert ask_redeem(owner,o.id,repeat(md5(o.id::text),2),now());
    assert not ask_redeem(owner,o.id,repeat(md5(o.id::text),2),now());
    if item.kind='crochet' then
      update gifts set payload='{"animal":"fox"}' where id=g.id;
      begin
        update gifts set payload='{"animal":"fox","partner":"lion"}' where id=g.id;
        assert item.plan='duo';
      exception when check_violation then assert item.plan='single';
      end;
    end if;
    g:=send_gift(g.id,now()+interval '1 day');
    assert g.expires_at-g.unlock_at=make_interval(days=>item.days);
    assert (send_gift(g.id,now()+interval '2 days')).expires_at=g.expires_at;
    raise notice '% passed',item.plan;
    update ask_orders set last_attempt=null where id=o.id;
  end loop;
end $$;
rollback;
