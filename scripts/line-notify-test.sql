-- Run against the LOCAL database only: everything is rolled back.
-- docker exec -i supabase_db_presentforyou psql -U postgres -v ON_ERROR_STOP=1 < scripts/line-notify-test.sql
begin;
do $$
declare owner uuid := gen_random_uuid(); quiet uuid := gen_random_uuid(); reader uuid := gen_random_uuid();
  g public.gifts; q public.gifts; kinds text[]; n int;
begin
  insert into auth.users(id, instance_id, aud, role, raw_app_meta_data)
    select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"line_sub":"U00000000000000000000000000000001"}'::jsonb
    from unnest(array[owner, quiet, reader]) u;
  insert into line_settings(user_id, gifts, dates) values (owner, true, true);
  insert into gifts(owner_id, type, recipient_name) values (owner, 'ask', 'Mind') returning * into g;
  insert into gifts(owner_id, type) values (quiet, 'ask') returning * into q;
  update gifts set status = 'sent', unlock_at = now(), expires_at = now() + interval '1 hour' where id in (g.id, q.id);

  -- the sender looking at their own gift tells them nothing
  perform set_config('request.jwt.claims', jsonb_build_object('sub', owner)::text, true);
  perform open_gift(g.slug);
  perform reply_to_gift(g.slug, '♥', '');
  update replies set seen = true where gift_id = g.id;
  assert not exists (select from line_outbox), 'own preview was announced';

  perform set_config('request.jwt.claims', jsonb_build_object('sub', reader)::text, true);
  for i in 1..2 loop
    perform open_gift(g.slug); perform open_gift(q.slug);
    perform reply_to_gift(g.slug, '♥', ''); perform reply_to_gift(q.slug, '♥', '');
    perform reply_to_gift(g.slug, '', 'SECRET');
    perform answer_gift(g.slug, 0, 1);
  end loop;
  select array_agg(kind order by kind) into kinds from line_outbox where gift_id = g.id;
  assert kinds = '{opened,react,reply,yes}', 'wrong messages: ' || kinds::text;
  assert not exists (select from line_outbox where user_id = quiet), 'messages without opting in';
  update replies set seen = true where gift_id = g.id;
  perform reply_to_gift(g.slug, '', 'again');
  assert (select count(*) from line_outbox where gift_id = g.id) = 5, 'a reply after reading is news';
  for i in 1..20 loop
    update replies set seen = true where gift_id = g.id;
    perform reply_to_gift(g.slug, '★', '');
  end loop;
  assert (select count(*) from line_outbox where gift_id = g.id) = 8, 'the cap per gift does not hold';

  -- claiming: each row once, given up on or sent only once
  select count(*) filter (where c.line_sub like 'U%') into n from claim_line_outbox(100) c;
  assert n = 8, 'claimed ' || n;
  assert not exists (select from claim_line_outbox(100)), 'claimed twice';
  update line_outbox set claimed_at = now() - interval '3 minutes';
  perform finish_line_outbox(id) from line_outbox where kind = 'opened';
  perform finish_line_outbox(id, 'refused') from line_outbox where kind = 'yes';
  assert (select count(*) from claim_line_outbox(100)) = 6, 'only unfinished rows are retried';
  update line_outbox set claimed_at = null;
  update line_settings set gifts = false where user_id = owner;
  assert not exists (select from claim_line_outbox(100)), 'sent after switching off';
  update line_settings set gifts = true where user_id = owner;
  update line_outbox set created_at = now() - interval '1 day';
  assert not exists (select from claim_line_outbox(100)), 'stale news sent';
  delete from line_outbox;

  -- a broken queue must not stop the recipient
  alter table line_outbox add constraint broken check (false) not valid;
  assert reply_to_gift(g.slug, '', 'still works'), 'reply failed with the queue';
  alter table line_outbox drop constraint broken;

  insert into push_dates(user_id, month, day) values (owner, 1, 2), (owner, 1, 8), (owner, 2, 29), (quiet, 1, 2);
  assert queue_date_reminders('2026-12-26') = 1, 'a week ahead, across the year, only for those who asked';
  assert queue_date_reminders('2026-12-26') = 0, 'reminded twice';
  assert queue_date_reminders('2026-12-27') = 0, 'nothing due';
  assert queue_date_reminders('2027-01-01') = 1, 'two days due at once are one message';
  assert (select array_agg(days || ' ' || on_date order by on_date, days) from line_outbox) = array['1 2027-01-02', '7 2027-01-02'], 'nearest first';
  assert queue_date_reminders('2027-02-21') = 1 and queue_date_reminders('2027-02-27') = 1, '29 February in a short year';
  assert queue_date_reminders('2028-02-27') = 0 and queue_date_reminders('2028-02-28') = 1, '29 February in a leap year';
  assert queue_date_reminders('2027-12-26') = 1, 'next year reminds again';
  assert (select count(*) from claim_line_outbox(100) where kind = 'date' and days in (1, 7)) = 6, 'reminder rows';

  perform set_config('t.owner', owner::text, true);
end $$;

-- what a browser may do
set local role authenticated;
do $$
declare t text;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('t.owner'))::text, true);
  foreach t in array array['select from line_outbox', 'select from line_settings', 'select claim_line_outbox(1)', 'select queue_date_reminders()',
    'update line_settings set gifts = true',
    format('select queue_gift_line(%L, %L)', gen_random_uuid(), 'opened')] loop
    begin
      execute t;
      raise exception 'allowed: %', t;
    exception when insufficient_privilege then null; end;
  end loop;
end $$;
rollback;
