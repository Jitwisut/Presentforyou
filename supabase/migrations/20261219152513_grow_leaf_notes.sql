-- A note belongs to the watering itself. The existing primary key limits
-- each role to one note per Bangkok day, even when two tabs submit together.
alter table public.grow_waterings
  add column note text check (char_length(note) between 1 and 120),
  add column noted_at timestamptz;

create or replace function public.grow_state(p_gift uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'grown', public.grow_days(p_gift),
    'need', public.grow_need(),
    'today', public.grow_today(),
    'role', case when auth.uid() = (select owner_id from public.gifts where id = p_gift)
                 then 'owner' else 'recipient' end,
    'owner_today', coalesce(bool_or(day = public.grow_today() and role = 'owner'), false),
    'recipient_today', coalesce(bool_or(day = public.grow_today() and role = 'recipient'), false),
    'notes', coalesce(jsonb_agg(jsonb_build_object('day', day, 'role', role, 'text', note)
      order by noted_at, role) filter (where note is not null), '[]'::jsonb))
  from public.grow_waterings where gift_id = p_gift;
$$;

-- Keep the existing link-based recipient model. Never take a role from the browser.
create or replace function public.leave_grow_note(p_slug text, p_day date, p_note text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g public.gifts;
  author text;
  body text := regexp_replace(p_note, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  select * into g from public.gifts where slug = p_slug and status = 'sent' and type = 'grow' for update;
  if not found or g.unlock_at > now() or g.expires_at < now() then return null; end if;
  if p_day is distinct from public.grow_today() or body is null or char_length(body) not between 1 and 120
     or body ~ '[[:cntrl:]]' then return null; end if;
  author := case when auth.uid() = g.owner_id then 'owner' else 'recipient' end;
  -- Allow both final notes on bloom day, including clients using older watering code.
  if (select count(*) from (select day from public.grow_waterings
        where gift_id = g.id and day < p_day group by day having count(*) = 2) d) >= public.grow_need()
    then return null; end if;
  update public.grow_waterings set note = body, noted_at = clock_timestamp()
    where gift_id = g.id and day = p_day and role = author and note is null;
  if not found and not exists (select 1 from public.grow_waterings
    where gift_id = g.id and day = p_day and role = author and note = body)
    then return null; end if;
  return jsonb_build_object('grow', public.grow_state(g.id), 'payload', public.grow_visible(g.payload, g.id));
end $$;

revoke all on function public.leave_grow_note(text,date,text) from public;
grant execute on function public.leave_grow_note(text,date,text) to anon, authenticated;
