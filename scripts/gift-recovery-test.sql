-- Run against a disposable PostgreSQL database with the migrations and Supabase auth.uid().
begin;
insert into auth.users(id) values('10000000-0000-0000-0000-000000000001');
insert into admins(user_id,role) select id,'owner' from auth.users where id='10000000-0000-0000-0000-000000000001';
insert into gifts(owner_id, type, id) values('10000000-0000-0000-0000-000000000001','cake','10000000-0000-0000-0000-000000000002');
insert into cake_showcase(id,gift_id,owner_id,title,design,thumb,reports,hidden)
  select '10000000-0000-0000-0000-000000000003',id,owner_id,'test','{}','',1,true from gifts where id='10000000-0000-0000-0000-000000000002';
insert into showcase_reports(entry_id,user_id) select id,owner_id from cake_showcase where id='10000000-0000-0000-0000-000000000003';
set local role service_role;
do $$
begin
  perform retire_expired_clips();
  perform dismiss_showcase_reports('10000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001');
  assert exists(select from cake_showcase where id='10000000-0000-0000-0000-000000000003' and hidden and reports=0);
  assert not exists(select from showcase_reports where entry_id='10000000-0000-0000-0000-000000000003');
  assert exists(select from admin_audit where action='showcase.clear_reports');
end $$;
reset role;
do $$
declare owner uuid := gen_random_uuid(); g gifts; sent gifts;
begin
  perform set_config('request.jwt.claim.sub',owner::text,true);
  insert into auth.users(id) values(owner);
  insert into gifts(owner_id,type) values(owner,'bouquet') returning * into g;
  begin
    perform send_gift(g.id, now() - interval '1 minute');
    raise exception 'expired time accepted';
  exception when others then
    if sqlerrm <> 'unlock_in_past' then raise; end if;
  end;
  sent := send_gift(g.id, now() + interval '1 hour');
  assert sent.unlock_at = now() + interval '1 hour';
  assert (send_gift(g.id,null)).unlock_at = sent.unlock_at;
  insert into answers(gift_id,clip_path) values(g.id,'test/a.mp4');
  begin
    delete from gifts where id=g.id;
    assert exists(select from clip_cleanup where path='test/a.mp4');
    raise exception 'simulate rollback';
  exception when raise_exception then
    if sqlerrm <> 'simulate rollback' then raise; end if;
  end;
  assert not exists(select from clip_cleanup where path='test/a.mp4');
  assert exists(select from answers where gift_id=g.id and clip_path='test/a.mp4');
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  assert not remove_reaction_clip(g.id);
  perform set_config('request.jwt.claim.sub',owner::text,true);
  assert remove_reaction_clip(g.id);
  assert not remove_reaction_clip(g.id);
  assert exists(select from clip_cleanup where path='test/a.mp4');
  perform finish_clip_cleanup(array['test/a.mp4']);
  assert not exists(select from clip_cleanup where path='test/a.mp4');
  update answers set clip_path='test/b.mp4' where gift_id=g.id;
  delete from gifts where id=g.id;
  assert exists(select from clip_cleanup where path='test/b.mp4');
end $$;
-- Exercise all 33 gift/package combinations using synthetic order references.
do $$
declare
  kind text; pkg text; buyer uuid; g gifts; o ask_orders; amount integer;
  transfer text; previous text;
begin
  foreach kind in array array['bouquet','cake','card','photobooth','crochet','ask','jar','grow','christmas','snowglobe','countdown'] loop
    foreach pkg in array array['starter','lover','forever'] loop
      buyer := gen_random_uuid();
      perform set_config('request.jwt.claim.sub',buyer::text,true);
      insert into auth.users(id) values(buyer);
      insert into gifts(owner_id,type,group_mode) values(buyer,kind,kind='countdown') returning * into g;
      if pkg <> 'starter' then
        amount := case when pkg='lover' then 39 else 59 end;
        o := ask_checkout(buyer,g.id,'pkg_'||pkg,amount);
        assert o.id is not null;
        assert (ask_checkout(buyer,g.id,'pkg_'||pkg,amount)).id=o.id;
        assert (ask_begin_check(buyer,o.id)).id=o.id;
        assert (ask_begin_check(buyer,o.id)).id is null;
        if previous is not null then
          assert not ask_redeem(buyer,o.id,previous,now());
          assert (select package='starter' from gifts where id=g.id);
        end if;
        transfer := replace(o.id::text,'-','') || repeat('0',32);
        assert ask_redeem(buyer,o.id,transfer,now());
        previous := transfer;
      end if;
      if pkg='starter' and kind in ('grow','snowglobe') then
        begin
          perform send_gift(g.id,null);
          raise exception 'unexpected free send for %',kind;
        exception when check_violation then null;
        end;
      else
        g := send_gift(g.id,null);
        assert g.package=pkg and g.status='sent';
        assert g.expires_at-g.unlock_at = (case pkg when 'starter' then interval '1 hour' when 'lover' then interval '15 days' else interval '365 days' end);
        assert (open_gift(g.slug)->>'paid')::boolean = (pkg <> 'starter');
      end if;
    end loop;
  end loop;
end $$;
-- Simulate an edit from another device between saving and publishing.
do $$
declare
  buyer uuid := gen_random_uuid(); g gifts; original timestamptz; sent gifts;
begin
  insert into auth.users(id) values(buyer);
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  insert into gifts(owner_id,type,draft_unlock_at,updated_at)
    values(buyer,'bouquet',now()+interval '1 hour',now()-interval '1 day') returning * into g;
  original := g.updated_at;
  update gifts set draft_unlock_at=now()+interval '2 hours' where id=g.id returning * into g;
  update gifts set sender_name='stale' where id=g.id and updated_at=original;
  assert not found;
  begin
    perform publish_draft(g.id,original,g.draft_unlock_at);
    raise exception 'stale publish accepted';
  exception when others then if sqlerrm <> 'draft_changed' then raise; end if;
  end;
  begin
    perform publish_draft(g.id,g.updated_at,null);
    raise exception 'early publish accepted';
  exception when others then if sqlerrm <> 'draft_changed' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  begin
    perform publish_draft(g.id,g.updated_at,g.draft_unlock_at);
    raise exception 'wrong owner';
  exception when others then if sqlerrm <> 'not_found' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  sent := publish_draft(g.id,g.updated_at,g.draft_unlock_at);
  assert sent.unlock_at = g.draft_unlock_at;
  assert (publish_draft(g.id,g.updated_at,null)).unlock_at = sent.unlock_at;
end $$;
rollback;
