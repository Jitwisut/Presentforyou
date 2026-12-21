-- Error log for the admin panel: crashes from browsers and from the server, kept 30 days.
-- Only the server (service role) writes or reads it; nothing here is visible to visitors.

create table public.app_errors (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source     text not null check (source in ('browser', 'server')),
  message    text not null check (char_length(message) <= 500),
  path       text check (char_length(path) <= 200),
  digest     text check (char_length(digest) <= 64),
  stack      text check (char_length(stack) <= 2000),
  user_agent text check (char_length(user_agent) <= 200)
);
create index app_errors_created_at on public.app_errors (created_at desc);

alter table public.app_errors enable row level security;
revoke all on public.app_errors from public, anon, authenticated;
grant select, insert, delete on public.app_errors to service_role;

-- Adds one row unless the site already logged 300 in the last 10 minutes (a crash loop or a flood must not
-- fill the database), and trims rows older than 30 days on the way. Returns whether the row was kept.
create function public.app_error_add(p_source text, p_message text, p_path text, p_digest text, p_stack text, p_user_agent text)
returns boolean language plpgsql set search_path = public as $$
begin
  if (select count(*) from app_errors where created_at > now() - interval '10 minutes') >= 300 then return false; end if;
  delete from app_errors where created_at < now() - interval '30 days';
  insert into app_errors (source, message, path, digest, stack, user_agent)
  values (p_source, left(p_message, 500), left(p_path, 200), left(p_digest, 64), left(p_stack, 2000), left(p_user_agent, 200));
  return true;
end $$;

revoke all on function public.app_error_add(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.app_error_add(text, text, text, text, text, text) to service_role;
