-- Notifications for the installed site: a gift was opened or answered, water the tree tonight, a special day is near.
-- Stands on its own: it adds four tables and a few functions, and changes nothing that is already there.
-- Everything here is reached only by the server (service_role). The site hides notifications until this has run.

-- The site's own key pair for push services. The server makes it on first use and it never leaves the server.
create table public.push_keys (
  id          boolean primary key default true check (id),
  public_key  text not null,
  private_key text not null,
  created_at  timestamptz not null default now()
);

-- One row per device that said yes. user_id is null when somebody only follows a tree they were given.
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  endpoint   text not null unique check (char_length(endpoint) between 20 and 1000),
  p256dh     text not null check (char_length(p256dh) = 87),
  auth       text not null check (char_length(auth) = 22),
  user_id    uuid references auth.users(id) on delete cascade,
  opened     boolean not null default true,
  water      boolean not null default true,
  dates      boolean not null default true,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user on public.push_subscriptions(user_id);

-- Trees a device follows as the person who received them. The sender's own trees are found through user_id.
create table public.push_trees (
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  gift_id         uuid not null references public.gifts(id) on delete cascade,
  primary key (subscription_id, gift_id)
);

-- A day and a month, nothing else: no year, no name, no reason.
create table public.push_dates (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  month      int not null check (month between 1 and 12),
  day        int not null check (day between 1 and case when month = 2 then 29 when month in (4,6,9,11) then 30 else 31 end),
  created_at timestamptz not null default now(),
  unique (user_id, month, day)
);

-- What was already sent, so nothing arrives twice.
create table public.push_log (
  key text primary key,
  at  timestamptz not null default now()
);

alter table public.push_keys enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.push_trees enable row level security;
alter table public.push_dates enable row level security;
alter table public.push_log enable row level security;
revoke all on public.push_keys, public.push_subscriptions, public.push_trees, public.push_dates, public.push_log from public, anon, authenticated;
grant all on public.push_keys, public.push_subscriptions, public.push_trees, public.push_dates, public.push_log to service_role;

-- Save a device. When a guest signs in, the same device moves to the account and brings the guest's dates along.
create function public.push_save(p_endpoint text, p_p256dh text, p_auth text, p_user uuid, p_tree text) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare s public.push_subscriptions; v_before uuid; v_gift uuid;
begin
  select user_id into v_before from push_subscriptions where endpoint = p_endpoint;
  insert into push_subscriptions(endpoint, p256dh, auth, user_id) values (p_endpoint, p_p256dh, p_auth, p_user)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth,
    user_id = coalesce(excluded.user_id, push_subscriptions.user_id)
  returning * into s;
  if v_before is distinct from p_user and p_user is not null
     and exists (select 1 from auth.users where id = v_before and is_anonymous) then
    insert into push_dates(user_id, month, day) select p_user, month, day from push_dates where user_id = v_before
      order by created_at limit greatest(0, 5 - (select count(*) from push_dates where user_id = p_user))
      on conflict do nothing;
    delete from push_dates where user_id = v_before;
  end if;
  if p_user is not null then
    delete from push_subscriptions where id in (
      select id from push_subscriptions where user_id = p_user and id <> s.id order by created_at desc offset 9);
  end if;
  if p_tree is not null then
    select id into v_gift from gifts where slug = p_tree and type = 'grow' and status = 'sent' and owner_id is distinct from p_user;
    if found then insert into push_trees values (s.id, v_gift) on conflict do nothing; end if;
  end if;
  return jsonb_build_object('opened', s.opened, 'water', s.water, 'dates', s.dates,
    'trees', coalesce((select jsonb_agg(g.slug) from push_trees t join gifts g on g.id = t.gift_id where t.subscription_id = s.id), '[]'));
end $$;

create function public.push_add_date(p_user uuid, p_month int, p_day int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('push_dates' || p_user));
  if (select count(*) from push_dates where user_id = p_user) >= 5 then return false; end if;
  insert into push_dates(user_id, month, day) values (p_user, p_month, p_day) on conflict do nothing;
  return true;
end $$;

-- The recipient's browser says "just opened" or "just answered". Believed only when the gift itself shows it, and once.
create function public.push_event(p_slug text, p_kind text) returns table(endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare g public.gifts; v_key text;
begin
  select * into g from gifts where slug = p_slug and status = 'sent' and type <> 'countdown';
  if not found then return; end if;
  if p_kind = 'opened' and g.opened_at > now() - interval '15 minutes' then
    v_key := 'opened:' || g.id;
  elsif p_kind = 'reply' and (
    exists (select 1 from replies r where r.gift_id = g.id and r.created_at > now() - interval '2 minutes')
    or exists (select 1 from answers a where a.gift_id = g.id and a.answered_at > now() - interval '2 minutes')) then
    -- hearts come in handfuls: one word in ten minutes is enough
    v_key := 'reply:' || g.id || ':' || floor(extract(epoch from now()) / 600);
  else return; end if;
  insert into push_log(key) values (v_key) on conflict do nothing;
  if not found then return; end if;
  return query select s.endpoint, s.p256dh, s.auth from push_subscriptions s where s.user_id = g.owner_id and s.opened;
end $$;

-- Tonight's reminders: trees that are alive, opened, not in bloom, and not watered today by the person behind the device.
create function public.push_due_water() returns table(endpoint text, p256dh text, auth text, slug text, trees int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with alive as (
    select g.id, g.slug, g.owner_id from gifts g
    where g.type = 'grow' and g.status = 'sent' and g.opened_at is not null and g.expires_at > now()
      and coalesce(g.unlock_at, now()) <= now() and grow_days(g.id) < grow_need()
  ), follows as (
    select s.id sub, a.id gift, a.slug, 'owner' as role from push_subscriptions s join alive a on a.owner_id = s.user_id where s.water
    union
    select s.id, a.id, a.slug, 'recipient' from push_subscriptions s join push_trees t on t.subscription_id = s.id
      join alive a on a.id = t.gift_id where s.water and a.owner_id is distinct from s.user_id
  ), dry as (
    select f.sub, min(f.slug) slug, count(*)::int trees from follows f
    where not exists (select 1 from grow_waterings w where w.gift_id = f.gift and w.day = grow_today() and w.role = f.role)
    group by f.sub
  ), fresh as (
    insert into push_log(key) select 'water:' || grow_today() || ':' || d.sub from dry d on conflict do nothing returning key
  )
  select s.endpoint, s.p256dh, s.auth, d.slug, d.trees from dry d join push_subscriptions s on s.id = d.sub
  where 'water:' || grow_today() || ':' || d.sub in (select key from fresh);
end $$;

-- Special days that are 7 days or 1 day away, by the calendar in Bangkok. 29 February counts as the 28th in other years.
create function public.push_due_dates() returns table(endpoint text, p256dh text, auth text, days int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  delete from push_log where at < now() - interval '60 days';
  return query
  with ahead as (select n as days, grow_today() + n as on_day from unnest(array[7, 1]) n),
  due as (
    select s.id sub, min(a.days) days from push_dates d
    join ahead a on (extract(month from a.on_day) = d.month and extract(day from a.on_day) = d.day)
      or (d.month = 2 and d.day = 29 and extract(month from a.on_day) = 2 and extract(day from a.on_day) = 28 and extract(month from a.on_day + 1) = 3)
    join push_subscriptions s on s.user_id = d.user_id and s.dates
    group by s.id
  ), fresh as (
    insert into push_log(key) select 'date:' || grow_today() || ':' || sub from due on conflict do nothing returning key
  )
  select s.endpoint, s.p256dh, s.auth, due.days from due join push_subscriptions s on s.id = due.sub
  where 'date:' || grow_today() || ':' || due.sub in (select key from fresh);
end $$;

revoke all on function public.push_save(text, text, text, uuid, text), public.push_add_date(uuid, int, int), public.push_event(text, text),
  public.push_due_water(), public.push_due_dates() from public, anon, authenticated;
grant execute on function public.push_save(text, text, text, uuid, text), public.push_add_date(uuid, int, int), public.push_event(text, text),
  public.push_due_water(), public.push_due_dates() to service_role;
