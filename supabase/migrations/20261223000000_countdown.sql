-- "นับถอยหลังด้วยกัน" (countdown): friends write wishes into one room, and every wish turns into a firework
-- for everybody in the room at the same moment (unlock_at on the server clock).
--
-- payload = { title, headline, scene, from, wish, shape, color }   (the host's own wish lives in the payload)
-- contributions.flower = { kind: 'firework', shape, color }
-- Wishes stay in the database until unlock_at: open_gift() already refuses before that.

alter table public.gifts
  drop constraint gifts_type_check,
  add constraint gifts_type_check check (type in
    ('bouquet','cake','crochet','photobooth','ask','christmas','snowglobe','card','jar','grow','countdown'));

-- A countdown is always a group room.
alter table public.gifts add constraint countdown_group check (type <> 'countdown' or group_mode);

-- Same body as 20261130010000_booth_coshoot.sql, plus the room link for a countdown that has been started:
-- the invite link is the only link its friends get, so it has to lead on to the room.
create or replace function public.get_group(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'type', g.type, 'recipient_name', g.recipient_name, 'sender_name', g.sender_name,
    'closed', g.status = 'sent' and g.unlock_at <= now(),
    'booth', case when g.type = 'photobooth' then jsonb_build_object(
        'booth', g.payload -> 'booth',
        'layout', g.payload -> 'layout',
        'filter', g.payload -> 'filter',
        'slots', jsonb_array_length(coalesce(g.payload -> 'slots', '[]'::jsonb)),
        'owner_filled', coalesce((select jsonb_agg(i - 1) from jsonb_array_elements(g.payload -> 'slots') with ordinality as s(v, i)
                                  where s.v ->> 'photo' is not null), '[]'::jsonb)
      ) end,
    'countdown', case when g.type = 'countdown' and g.status = 'sent' then jsonb_build_object(
        'slug', g.slug, 'title', g.payload -> 'title', 'scene', g.payload -> 'scene', 'unlock_at', g.unlock_at
      ) end,
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'flower',
                                 case when g.type = 'photobooth' then jsonb_build_object('slot', c.flower -> 'slot') else c.flower end)
                                 order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb))
  from gifts g where g.group_token = p_token and g.group_mode;
$$;

-- What the waiting room shows: who is here and when it starts. Never the wishes themselves.
create function public.countdown_room(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', g.payload -> 'title', 'headline', g.payload -> 'headline', 'scene', g.payload -> 'scene',
    'host', g.sender_name, 'token', g.group_token,
    'unlock_at', g.unlock_at, 'expires_at', g.expires_at, 'server_now', now(),
    'lanterns', jsonb_build_array(jsonb_build_object('name', g.sender_name, 'color', g.payload -> 'color'))
      || coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'color', c.flower -> 'color') order by c.created_at)
                   from contributions c where c.gift_id = g.id), '[]'::jsonb))
  from gifts g where g.slug = p_slug and g.type = 'countdown' and g.status = 'sent' and g.expires_at > now();
$$;
revoke all on function public.countdown_room(text) from public;
grant execute on function public.countdown_room(text) to anon, authenticated;
