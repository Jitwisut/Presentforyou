-- Run against a disposable PostgreSQL database with the migrations and Supabase auth.uid(). Nothing is committed.
begin;
do $$
declare sender uuid := gen_random_uuid(); other uuid := gen_random_uuid(); sent uuid; draft uuid; r jsonb; seen timestamptz; n int;
begin
  insert into auth.users(id) values (sender), (other);
  insert into gifts(owner_id,type,status,sent_at) values(sender,'cake','sent',now()) returning id into sent;
  insert into gifts(owner_id,type) values(sender,'cake') returning id into draft;

  perform set_config('request.jwt.claim.sub', other::text, true);
  begin perform submit_review(sent,5,'รีวิวของคนอื่นไม่ได้','x'); raise exception 'stranger accepted';
  exception when others then if sqlerrm <> 'not_found' then raise; end if; end;

  perform set_config('request.jwt.claim.sub', sender::text, true);
  begin perform submit_review(draft,5,'ยังไม่ได้ส่งของขวัญ','x'); raise exception 'draft accepted';
  exception when others then if sqlerrm <> 'not_found' then raise; end if; end;
  begin perform submit_review(sent,6,'คะแนนเกินห้าดาว','x'); raise exception 'rating accepted';
  exception when check_violation then null; end;
  begin perform submit_review(sent,5,'         สั้น         ','x'); raise exception 'short accepted';
  exception when check_violation then null; end;

  r := submit_review(sent,2,'  โหลดช้าไปหน่อยแต่น่ารัก  ',' มิ้นท์ ');
  assert r->>'status'='pending' and r->>'body'='โหลดช้าไปหน่อยแต่น่ารัก' and r->>'display_name'='มิ้นท์';
  assert (public_reviews()->>'total')::int = 0, 'pending must stay private';

  update reviews set status='published' where gift_id=sent;
  r := public_reviews();
  assert (r->>'total')::int=1 and (r->>'average')::numeric=2 and r#>>'{items,0,type}'='cake';
  assert not (r#>'{items,0}' ? 'gift_id'), 'gift id must stay private';

  -- new words wait again, and a decision about the old words no longer matches
  select updated_at into seen from reviews where gift_id=sent;
  perform submit_review(sent,3,'แก้ไขรีวิวใหม่อีกครั้ง','มิ้นท์');
  assert (public_reviews()->>'total')::int = 0;
  update reviews set status='published' where gift_id=sent and updated_at=seen;
  get diagnostics n = row_count;
  assert n = 0, 'stale approval accepted';

  begin update reviews set status='hidden' where gift_id=sent; raise exception 'hidden without reason';
  exception when check_violation then null; end;
  update reviews set status='hidden', reason='spam' where gift_id=sent;

  assert not has_function_privilege('anon','public.submit_review(uuid,int,text,text)','execute');
  assert has_function_privilege('anon','public.public_reviews(int)','execute');
  assert not has_table_privilege('anon','public.reviews','select');
  assert not has_table_privilege('authenticated','public.reviews','insert,update');
  assert not has_column_privilege('service_role','public.reviews','body','update'), 'admins must not rewrite reviews';
end $$;

set local role authenticated;
do $$
declare me text := current_setting('request.jwt.claim.sub'); n int;
begin
  assert (select count(*) from reviews)=1, 'own review';
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  assert (select count(*) from reviews)=0, 'a stranger reads reviews';
  delete from reviews; get diagnostics n = row_count; assert n=0;
  perform set_config('request.jwt.claim.sub', me, true);
  delete from reviews; get diagnostics n = row_count; assert n=1;
end $$;
rollback;
