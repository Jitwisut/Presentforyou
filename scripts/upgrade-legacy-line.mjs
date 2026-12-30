// One-time SQL Editor upgrade from the unmerged 5d2f4ee LINE schema.
// Only for installations without Push or Darling. Fresh installs use migrations directly.
// Generate with node scripts/upgrade-legacy-line.mjs > /tmp/pfy-upgrade.sql
import { readFileSync } from "node:fs";
const migration = name => readFileSync(new URL("../supabase/migrations/" + name + ".sql", import.meta.url), "utf8");
const line = migration("20261231010000_line_notify");
const outbox = line.slice(line.indexOf("create table public.line_outbox"), line.indexOf("-- Queues one message"));
const reminders = line.slice(line.indexOf("create function public.queue_date_reminders"))
  .replaceAll("create function public.", "create or replace function public.");
if (!outbox.includes("line_outbox_date_once") || !reminders.includes("from public.push_dates")) throw Error("Check LINE migration format");
console.log(`begin;
set local lock_timeout = '3s';
set local statement_timeout = '30s';
lock table public.gifts, public.ask_orders, public.important_dates, public.line_outbox in access exclusive mode;
do $$
begin
  if exists (select from public.important_dates) or exists (select from public.line_outbox)
     or to_regclass('public.push_dates') is not null or to_regprocedure('public.package_tier(text)') is not null
     or not exists (select from information_schema.columns where table_schema='public' and table_name='line_outbox' and column_name='date_id')
  then raise exception 'Unexpected schema or active legacy data. Stop and reconcile first.'; end if;
end $$;
create temporary table counts_before on commit drop as
select (select count(*) from public.gifts) gifts, (select count(*) from public.ask_orders) orders;
${migration("20261230140000_notifications")}
${migration("20261231000000_darling")}
create schema line_archive_5d2f4ee;
revoke all on schema line_archive_5d2f4ee from public, anon, authenticated, service_role;
alter table public.line_outbox set schema line_archive_5d2f4ee;
alter table public.important_dates set schema line_archive_5d2f4ee;
alter function public.limit_important_dates() set schema line_archive_5d2f4ee;
alter function public.next_yearly(int,int,date) set schema line_archive_5d2f4ee;
alter function public.claim_line_outbox(int) set schema line_archive_5d2f4ee;
${outbox}
${reminders}
do $$
begin
  if (select gifts from counts_before) <> (select count(*) from public.gifts)
    or (select orders from counts_before) <> (select count(*) from public.ask_orders)
    or public.order_package('pkg_darling') is distinct from 'darling'
    or (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity
        and relname in ('line_outbox','line_settings','push_dates','push_subscriptions','push_keys','push_log','push_trees')) <> 7
    or has_function_privilege('authenticated','public.claim_line_outbox(int)','execute')
    or not has_function_privilege('service_role','public.claim_line_outbox(int)','execute')
  then raise exception 'Post-migration check failed'; end if;
end $$;
notify pgrst, 'reload schema';
commit;`);
