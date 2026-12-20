-- Separate from unlock_at so the draft never starts the delivery clock.
alter table public.gifts add column draft_unlock_at timestamptz;
grant insert (draft_unlock_at), update (draft_unlock_at) on public.gifts to authenticated;

-- Guard the gap between persisting the content and publishing it.
create function public.publish_draft(p_id uuid, p_version timestamptz, p_unlock_at timestamptz)
returns public.gifts language plpgsql security definer set search_path = '' as $$
declare g public.gifts;
begin
  select * into g from public.gifts
   where id = p_id and owner_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if g.status = 'sent' then return g; end if;
  if g.updated_at is distinct from p_version or g.draft_unlock_at is distinct from p_unlock_at then
    raise exception 'draft_changed';
  end if;
  return public.send_gift(p_id, p_unlock_at);
end $$;
revoke all on function public.publish_draft(uuid,timestamptz,timestamptz) from public, anon;
grant execute on function public.publish_draft(uuid,timestamptz,timestamptz) to authenticated;
