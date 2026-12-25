-- Forever extras: a special gift box, something falling around the gift, a special 3D item, and saved pictures without the mark.
-- The sender may try them on any draft, so the column is theirs to write. What the recipient gets is decided here:
-- only a gift whose package is Forever returns its extras. The old per-product plans do not count.
alter table public.gifts add column extras jsonb not null default '{}'::jsonb
  constraint extras_shape check (jsonb_typeof(extras) = 'object' and pg_column_size(extras) < 1000);
grant insert (extras), update (extras) on public.gifts to authenticated;

-- null = not a Forever gift. An empty object = Forever with nothing picked (its saved pictures still carry no mark).
create function public.forever_extras(g public.gifts) returns jsonb
language sql immutable set search_path = public as $$
  select case when g.package = 'forever' then g.extras end;
$$;
revoke all on function public.forever_extras(public.gifts) from public, anon, authenticated;

-- Same bodies as before (20261130000000, 20261219020000, 20261223000000) plus the extras.
-- The envelope only needs the box; what is inside stays a surprise until the gift is opened.
create or replace function public.peek_gift(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'type', type, 'sender_name', sender_name, 'recipient_name', recipient_name,
    'unlock_at', unlock_at, 'expires_at', expires_at,
    'locked', unlock_at > now(), 'expired', expires_at < now(), 'server_now', now(),
    'extras', forever_extras(gifts) - 'effect' - 'item')
  from gifts where slug = p_slug and status = 'sent';
$$;

create or replace function public.open_gift(p_slug text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  select * into g from gifts where slug = p_slug and status = 'sent';
  if not found then return null; end if;
  if g.unlock_at > now() then
    return jsonb_build_object('locked', true, 'unlock_at', g.unlock_at, 'server_now', now(),
                              'sender_name', g.sender_name, 'recipient_name', g.recipient_name, 'type', g.type);
  end if;
  if g.expires_at < now() then
    return jsonb_build_object('expired', true, 'sender_name', g.sender_name, 'type', g.type);
  end if;
  if g.opened_at is null and g.owner_id is distinct from auth.uid() then
    update gifts set opened_at = now() where id = g.id;
  end if;
  return jsonb_build_object(
    'type', g.type,
    'payload', case g.type when 'jar' then jar_visible(g.payload)
                           when 'grow' then grow_visible(g.payload, g.id)
                           else g.payload end,
    'grow', case when g.type = 'grow' then grow_state(g.id) end,
    'ask_plan', g.ask_plan, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'unlock_at', g.unlock_at, 'server_now', now(),
    'extras', forever_extras(g),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;

create or replace function public.countdown_room(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', g.payload -> 'title', 'headline', g.payload -> 'headline', 'scene', g.payload -> 'scene',
    'host', g.sender_name, 'token', g.group_token,
    'unlock_at', g.unlock_at, 'expires_at', g.expires_at, 'server_now', now(),
    'extras', forever_extras(g),
    'lanterns', jsonb_build_array(jsonb_build_object('name', g.sender_name, 'color', g.payload -> 'color'))
      || coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'color', c.flower -> 'color') order by c.created_at)
                   from contributions c where c.gift_id = g.id), '[]'::jsonb))
  from gifts g where g.slug = p_slug and g.type = 'countdown' and g.status = 'sent' and g.expires_at > now();
$$;
