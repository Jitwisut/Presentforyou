-- Accounts: email / Google / LINE sign-in on top of the silent anonymous senders.
-- A guest's gifts move to the real account when they sign in (see /api/auth/merge).

-- Moves everything a guest (anonymous user) owns to a real account. Called only by the server with the
-- service role, after it has checked a signed merge ticket for p_from and the session token of p_to.
create or replace function public.merge_guest_account(p_from uuid, p_to uuid) returns int
language plpgsql security definer set search_path = public, auth as $$
declare moved int;
begin
  if p_from is null or p_to is null or p_from = p_to then return 0; end if;
  if not exists (select 1 from auth.users where id = p_from and is_anonymous) then raise exception 'merge_not_guest'; end if;
  if not exists (select 1 from auth.users where id = p_to and not coalesce(is_anonymous, false)) then raise exception 'merge_bad_target'; end if;

  update public.gifts set owner_id = p_to where owner_id = p_from;
  get diagnostics moved = row_count;
  update public.cake_showcase set owner_id = p_to where owner_id = p_from;
  update public.ask_orders set owner_id = p_to where owner_id = p_from;

  insert into public.showcase_likes(entry_id, user_id) select entry_id, p_to from public.showcase_likes where user_id = p_from on conflict do nothing;
  delete from public.showcase_likes where user_id = p_from;
  insert into public.showcase_reports(entry_id, user_id) select entry_id, p_to from public.showcase_reports where user_id = p_from on conflict do nothing;
  delete from public.showcase_reports where user_id = p_from;
  return moved;
end $$;
revoke all on function public.merge_guest_account(uuid, uuid) from public, anon, authenticated;
grant execute on function public.merge_guest_account(uuid, uuid) to service_role;

-- LINE has no Supabase provider: LINE users are ordinary users with a reserved placeholder address,
-- created by the server after it has verified the LINE id_token. This looks one up by that address.
create or replace function public.auth_user_by_email(p_email text) returns table(id uuid, line_sub text)
language sql security definer stable set search_path = auth, public as $$
  select u.id, u.raw_app_meta_data ->> 'line_sub' from auth.users u where lower(u.email) = lower(p_email) limit 1
$$;
revoke all on function public.auth_user_by_email(text) from public, anon, authenticated;
grant execute on function public.auth_user_by_email(text) to service_role;

-- (No trigger guards the placeholder domain: GoTrue writes app_metadata in a second statement, so a trigger cannot tell a
-- LINE user from a hand-made one. The LINE callback instead refuses any placeholder user whose app_metadata.line_sub does
-- not match the verified LINE id, so pre-registering an address can lock one LINE id out at worst, never take it over.)
