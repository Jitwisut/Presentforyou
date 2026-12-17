-- Admin panel: who may sign in, where money is received, and the switches the payment flow reads.
-- Everything here is private: only the Next.js server (service_role) touches these tables.

create table public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'viewer' check (role in ('owner','viewer')),
  created_at timestamptz not null default now()
);

create table public.payment_accounts (
  id          uuid primary key default gen_random_uuid(),
  label       text not null check (char_length(label) between 1 and 40),
  holder_name text not null check (char_length(holder_name) between 1 and 60),
  kind        text not null check (kind in ('phone','taxid')),
  number      text not null,
  is_primary  boolean not null default false,
  active      boolean not null default false,
  created_at  timestamptz not null default now(),
  -- same rule as PROMPTPAY_ID in src/lib/slip2go.ts: mobile 06/08/09 or 13-digit tax id
  constraint payment_number_format check (
    (kind = 'phone' and number ~ '^0[689][0-9]{8}$') or (kind = 'taxid' and number ~ '^[0-9]{13}$')),
  constraint payment_primary_active check (not is_primary or active)
);
create unique index payment_accounts_one_primary on public.payment_accounts(is_primary) where is_primary;

create table public.site_settings (
  key        text primary key check (key in ('payments_enabled')),
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table public.admin_audit (
  id         bigint generated always as identity primary key,
  admin_id   uuid references auth.users(id) on delete set null,
  action     text not null check (char_length(action) <= 60),
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_recent on public.admin_audit(created_at desc);

alter table public.admins enable row level security;
alter table public.payment_accounts enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_audit enable row level security;
revoke all on public.admins, public.payment_accounts, public.site_settings, public.admin_audit from public, anon, authenticated;
grant select on public.admins to service_role;
grant select, insert, update, delete on public.payment_accounts, public.site_settings to service_role;
grant select, insert on public.admin_audit to service_role;

-- One transaction, so there is never a moment with two (or zero) primary accounts.
create function public.admin_set_primary(p_id uuid) returns boolean
language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from payment_accounts where id = p_id) then return false; end if;
  update payment_accounts set is_primary = false where is_primary and id <> p_id;
  update payment_accounts set is_primary = true, active = true where id = p_id;
  return true;
end $$;

-- All dashboard numbers in one round trip. Days and months follow Thai time.
create function public.admin_dashboard() returns jsonb
language sql stable set search_path = public as $$
  with tz as (select now() at time zone 'Asia/Bangkok' as n),
  b as (select date_trunc('month', n) as m0, date_trunc('month', n) - interval '1 month' as m1, n::date as today from tz),
  days as (select d::date as day from b, generate_series(b.today - 29, b.today, interval '1 day') d),
  rev as (
    select (paid_at at time zone 'Asia/Bangkok')::date as day, sum(baht)::int as baht
    from ask_orders where paid_at >= now() - interval '40 days' group by 1),
  paid as (select baht, paid_at at time zone 'Asia/Bangkok' as at from ask_orders where paid_at is not null),
  sent as (select type, opened_at, sent_at at time zone 'Asia/Bangkok' as at from gifts where status = 'sent' and sent_at is not null)
  select jsonb_build_object(
    'revenue_30', (select jsonb_agg(coalesce(rev.baht, 0) order by days.day) from days left join rev using (day)),
    'revenue_month', (select coalesce(sum(baht), 0) from paid, b where at >= b.m0),
    'revenue_prev', (select coalesce(sum(baht), 0) from paid, b where at >= b.m1 and at < b.m0),
    'orders_month', (select count(*) from paid, b where at >= b.m0),
    'orders_prev', (select count(*) from paid, b where at >= b.m1 and at < b.m0),
    'sent_month', (select count(*) from sent, b where at >= b.m0),
    'sent_prev', (select count(*) from sent, b where at >= b.m1 and at < b.m0),
    'opened', (select count(*) from sent where opened_at is not null),
    'sent_total', (select count(*) from sent),
    'by_type', (select coalesce(jsonb_object_agg(type, c), '{}'::jsonb) from (select type, count(*) c from sent, b where at >= b.m0 group by type) t),
    'pending_orders', (select count(*) from ask_orders where paid_at is null and created_at > now() - interval '24 hours'),
    'reports_open', (select count(*) from cake_showcase where reports > 0 and not hidden)
  );
$$;

revoke all on function public.admin_set_primary(uuid), public.admin_dashboard() from public, anon, authenticated;
grant execute on function public.admin_set_primary(uuid), public.admin_dashboard() to service_role;
