-- LINE messages from our Official Account: tell the sender when a gift is opened or answered, and remind people
-- of their important dates. Everything is opt-in, and nothing here talks to LINE: rows wait in line_outbox until
-- the server (src/lib/linePush.ts) sends them.
-- Run after 20261230140000_notifications.sql: special days come from its push_dates, one list for LINE and for devices.

create table public.line_settings (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  gifts      boolean not null default false,
  dates      boolean not null default false,
  updated_at timestamptz not null default now()
);
-- Read and written by the server only: turning a switch on first checks that the person added the account as a friend.
alter table public.line_settings enable row level security;
revoke all on public.line_settings from public, anon, authenticated;
grant select, insert, update on public.line_settings to service_role;

create table public.line_outbox (
  id         uuid primary key default gen_random_uuid(), -- also LINE's retry key: a message is never delivered twice
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('opened', 'react', 'reply', 'yes', 'date')),
  gift_id    uuid references public.gifts(id) on delete cascade,
  on_date    date, -- the special day, and how many days ahead this reminds of it
  days       int,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  attempts   int not null default 0,
  sent_at    timestamptz,
  failed     text,
  constraint about_one check ((kind = 'date') = (on_date is not null and days is not null) and (kind = 'date') = (gift_id is null))
);
create index line_outbox_waiting_idx on public.line_outbox(created_at) where sent_at is null and failed is null;
create index line_outbox_gift_idx on public.line_outbox(gift_id);
create unique index line_outbox_date_once on public.line_outbox(user_id, on_date, days);
alter table public.line_outbox enable row level security;
revoke all on public.line_outbox from public, anon, authenticated;

-- Queues one message about a gift, if its sender asked for them. A cap per gift keeps one link from using up the quota.
create function public.queue_gift_line(p_gift uuid, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  select g.owner_id into v_owner from public.gifts g join public.line_settings s on s.user_id = g.owner_id and s.gifts
    where g.id = p_gift and g.type <> 'countdown';
  if not found or v_owner is not distinct from auth.uid() then return; end if;
  if (select count(*) from public.line_outbox where gift_id = p_gift) >= 8 then return; end if;
  insert into public.line_outbox(user_id, kind, gift_id) values (v_owner, p_kind, p_gift);
end $$;
revoke all on function public.queue_gift_line(uuid, text) from public, anon, authenticated;

-- A failure in here must never stop a recipient from opening or answering a gift.
create function public.gift_line_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_kind text;
begin
  if tg_table_name = 'gifts' then
    perform public.queue_gift_line(new.id, 'opened');
  elsif tg_table_name = 'answers' then
    perform public.queue_gift_line(new.gift_id, 'yes');
  else
    v_kind := case when new.message is null then 'react' else 'reply' end;
    -- one message until the sender has read what is there; words are still announced after a lone emoji
    if not exists (select 1 from public.replies r where r.gift_id = new.gift_id and r.id <> new.id and not r.seen
                   and (v_kind = 'react' or r.message is not null)) then
      perform public.queue_gift_line(new.gift_id, v_kind);
    end if;
  end if;
  return null;
exception when others then
  raise warning 'gift_line_event: %', sqlerrm;
  return null;
end $$;
revoke all on function public.gift_line_event() from public, anon, authenticated;
create trigger line_opened after update of opened_at on public.gifts
  for each row when (old.opened_at is null and new.opened_at is not null) execute function public.gift_line_event();
create trigger line_replied after insert on public.replies for each row execute function public.gift_line_event();
create trigger line_answered after insert on public.answers for each row execute function public.gift_line_event();

-- Once a day: special days that are 7 days or 1 day away, by the same rules as push_due_dates().
create function public.queue_date_reminders(p_today date default (now() at time zone 'Asia/Bangkok')::date) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.line_outbox where created_at < now() - interval '30 days';
  insert into public.line_outbox(user_id, kind, on_date, days)
  select d.user_id, 'date', p_today + min(a.days), min(a.days)
  from public.push_dates d
  join public.line_settings s on s.user_id = d.user_id and s.dates
  join (select x as days, p_today + x as on_day from unnest(array[7, 1]) x) a
    on (extract(month from a.on_day) = d.month and extract(day from a.on_day) = d.day)
    or (d.month = 2 and d.day = 29 and extract(month from a.on_day) = 2 and extract(day from a.on_day) = 28 and extract(month from a.on_day + 1) = 3)
  group by d.user_id
  on conflict (user_id, on_date, days) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Hands waiting messages to one sender at a time. LINE remembers a retry key for 24 hours, so older rows are left alone.
create function public.claim_line_outbox(p_limit int default 50)
returns table(id uuid, kind text, line_sub text, days int)
language sql security definer set search_path = '' as $$
  with picked as (
    select o.id from public.line_outbox o join public.line_settings s on s.user_id = o.user_id
    where o.sent_at is null and o.failed is null and o.attempts < 5
      and o.created_at > now() - interval '23 hours 30 minutes'
      and (o.claimed_at is null or o.claimed_at < now() - interval '2 minutes')
      and case when o.kind = 'date' then s.dates else s.gifts end
    order by o.created_at limit least(greatest(p_limit, 1), 100)
    for update of o skip locked
  ), claimed as (
    update public.line_outbox o set claimed_at = now(), attempts = o.attempts + 1 from picked where o.id = picked.id returning o.*
  )
  select c.id, c.kind, u.raw_app_meta_data ->> 'line_sub', c.days from claimed c join auth.users u on u.id = c.user_id;
$$;

create function public.finish_line_outbox(p_id uuid, p_failed text default null) returns void
language sql security definer set search_path = '' as $$
  update public.line_outbox set sent_at = case when p_failed is null then now() end, failed = left(p_failed, 200) where id = p_id;
$$;

revoke all on function public.queue_date_reminders(date), public.claim_line_outbox(int), public.finish_line_outbox(uuid, text)
  from public, anon, authenticated;
grant execute on function public.queue_date_reminders(date), public.claim_line_outbox(int), public.finish_line_outbox(uuid, text)
  to service_role;
