-- LINE messages from our Official Account: tell the sender when a gift is opened or answered, and remind people
-- of their important dates. Everything is opt-in, and nothing here talks to LINE: rows wait in line_outbox until
-- the server (src/lib/linePush.ts) sends them.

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

create table public.important_dates (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 60 and title !~ '[[:cntrl:]]'),
  month        int not null check (month between 1 and 12),
  day          int not null,
  days_before  int not null default 3 check (days_before in (1, 3, 7)),
  -- the occurrence already reminded about, so each year gets one message
  reminded_for date,
  created_at   timestamptz not null default now(),
  constraint real_day check (day between 1 and case when month = 2 then 29 when month in (4, 6, 9, 11) then 30 else 31 end)
);
create index important_dates_owner_idx on public.important_dates(owner_id);
alter table public.important_dates enable row level security;
create policy dates_owner_select on public.important_dates for select to authenticated using (owner_id = auth.uid());
create policy dates_owner_delete on public.important_dates for delete to authenticated using (owner_id = auth.uid());
-- reminders go to a LINE account, so a guest has nowhere to receive them
create policy dates_owner_insert on public.important_dates for insert to authenticated
  with check (owner_id = auth.uid() and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false));
revoke all on public.important_dates from public, anon, authenticated;
grant select, delete on public.important_dates to authenticated;
grant insert (title, month, day, days_before) on public.important_dates to authenticated;

create function public.limit_important_dates() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('important_dates:' || new.owner_id, 0));
  if (select count(*) from public.important_dates where owner_id = new.owner_id) >= 30 then
    raise exception 'too_many_dates';
  end if;
  return new;
end $$;
revoke all on function public.limit_important_dates() from public, anon, authenticated;
create trigger limit_dates before insert on public.important_dates
  for each row execute function public.limit_important_dates();

create table public.line_outbox (
  id         uuid primary key default gen_random_uuid(), -- also LINE's retry key: a message is never delivered twice
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('opened', 'react', 'reply', 'yes', 'date')),
  gift_id    uuid references public.gifts(id) on delete cascade,
  date_id    uuid references public.important_dates(id) on delete cascade,
  on_date    date,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  attempts   int not null default 0,
  sent_at    timestamptz,
  failed     text,
  constraint about_one check ((kind = 'date') = (date_id is not null and on_date is not null) and (kind = 'date') = (gift_id is null))
);
create index line_outbox_waiting_idx on public.line_outbox(created_at) where sent_at is null and failed is null;
create index line_outbox_gift_idx on public.line_outbox(gift_id);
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

-- The next time a day of the year comes round, today included. 29 February falls on the 28th in other years.
create function public.next_yearly(p_month int, p_day int, p_from date) returns date
language sql immutable set search_path = '' as $$
  select min(d) from (
    select least(first + p_day - 1, (first + interval '1 month')::date - 1) as d
    from (select make_date(extract(year from p_from)::int + n, p_month, 1) as first from generate_series(0, 1) n) months
  ) days where d >= p_from;
$$;
revoke all on function public.next_yearly(int, int, date) from public, anon, authenticated;

-- Once a day. Also catches up on a day the job missed and on dates added late, as long as the date is still ahead.
create function public.queue_date_reminders(p_today date default (now() at time zone 'Asia/Bangkok')::date) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.line_outbox where created_at < now() - interval '30 days';
  with upcoming as (
    select d.id, public.next_yearly(d.month, d.day, p_today) as on_date
    from public.important_dates d join public.line_settings s on s.user_id = d.owner_id and s.dates
  ), due as (
    update public.important_dates d set reminded_for = u.on_date from upcoming u
    where u.id = d.id and u.on_date - p_today <= d.days_before and d.reminded_for is distinct from u.on_date
    returning d.id, d.owner_id, u.on_date
  )
  insert into public.line_outbox(user_id, kind, date_id, on_date) select owner_id, 'date', id, on_date from due;
  get diagnostics n = row_count;
  return n;
end $$;

-- Hands waiting messages to one sender at a time. LINE remembers a retry key for 24 hours, so older rows are left alone.
create function public.claim_line_outbox(p_limit int default 50)
returns table(id uuid, kind text, line_sub text, gift_type text, recipient_name text, title text, on_date date, days_left int)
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
  select c.id, c.kind, u.raw_app_meta_data ->> 'line_sub', g.type, g.recipient_name, d.title, c.on_date,
         c.on_date - (c.created_at at time zone 'Asia/Bangkok')::date
  from claimed c join auth.users u on u.id = c.user_id
  left join public.gifts g on g.id = c.gift_id left join public.important_dates d on d.id = c.date_id;
$$;

create function public.finish_line_outbox(p_id uuid, p_failed text default null) returns void
language sql security definer set search_path = '' as $$
  update public.line_outbox set sent_at = case when p_failed is null then now() end, failed = left(p_failed, 200) where id = p_id;
$$;

revoke all on function public.queue_date_reminders(date), public.claim_line_outbox(int), public.finish_line_outbox(uuid, text)
  from public, anon, authenticated;
grant execute on function public.queue_date_reminders(date), public.claim_line_outbox(int), public.finish_line_outbox(uuid, text)
  to service_role;
