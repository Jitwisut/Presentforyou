-- Sign-up throttle that survives serverless instances: one row per attempt, counted in a sliding window.
-- Only the Next.js server (service_role) touches it. The key is a keyed hash of the address, never the address itself.

create table public.signup_attempts (
  key text        not null,
  at  timestamptz not null default now()
);
create index signup_attempts_key_at on public.signup_attempts (key, at desc);
create index signup_attempts_at on public.signup_attempts (at);

alter table public.signup_attempts enable row level security;
revoke all on public.signup_attempts from public, anon, authenticated;
grant select, insert, delete on public.signup_attempts to service_role;

-- Records one attempt for p_key and says whether it is still within p_limit per p_window_seconds.
-- The advisory lock makes two simultaneous attempts count one after the other.
create or replace function public.signup_allow(p_key text, p_limit int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_key is null or char_length(p_key) > 100 or p_limit < 1 or p_window_seconds < 1 then raise exception 'signup_allow_bad_args'; end if;
  perform pg_advisory_xact_lock(hashtext('signup_allow:' || p_key));
  delete from signup_attempts where at < now() - interval '1 day';
  insert into signup_attempts(key) values (p_key);
  select count(*) into n from signup_attempts where key = p_key and at > now() - make_interval(secs => p_window_seconds);
  return n <= p_limit;
end $$;
revoke all on function public.signup_allow(text, int, int) from public, anon, authenticated;
grant execute on function public.signup_allow(text, int, int) to service_role;
