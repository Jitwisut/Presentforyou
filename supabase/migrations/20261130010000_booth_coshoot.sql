-- Photobooth co-shoot: friends claim an empty slot on the strip and drop their own photo in it.

-- one friend per slot, enforced by the database (no race between two phones)
create unique index contributions_one_per_slot
  on public.contributions (gift_id, ((flower ->> 'slot')))
  where flower ? 'slot';

-- shared clock for the synced 3-2-1 countdown (phones' clocks drift)
create or replace function public.server_now() returns timestamptz
language sql stable as $$ select now() $$;
grant execute on function public.server_now() to anon, authenticated;

-- get_group now also tells photobooth friends which slots are still free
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
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'flower',
                                 case when g.type = 'photobooth' then jsonb_build_object('slot', c.flower -> 'slot') else c.flower end)
                                 order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb))
  from gifts g where g.group_token = p_token and g.group_mode;
$$;

create or replace function public.claim_slot(p_token text, p_name text, p_slot int, p_photo text, p_message text default '')
returns text language plpgsql security definer set search_path = public as $$
declare g public.gifts; n int;
begin
  select * into g from gifts where group_token = p_token and group_mode and type = 'photobooth';
  if not found then return 'not_found'; end if;
  if g.status = 'sent' and g.unlock_at <= now() then return 'closed'; end if;
  n := jsonb_array_length(coalesce(g.payload -> 'slots', '[]'::jsonb));
  if p_slot is null or p_slot < 0 or p_slot >= n then return 'bad_slot'; end if;
  if g.payload -> 'slots' -> p_slot ->> 'photo' is not null then return 'taken'; end if;
  -- only photos that live in our own storage bucket (no hot-linking arbitrary external images)
  if p_photo is null or p_photo !~ '^https?://[^/]+/storage/v1/object/public/gift-media/' or char_length(p_photo) > 600 then return 'bad_photo'; end if;
  if char_length(btrim(coalesce(p_name, ''))) = 0 then return 'bad_name'; end if;
  begin
    insert into contributions(gift_id, name, message, flower)
    values (g.id, left(btrim(p_name), 40), left(coalesce(p_message, ''), 500),
            jsonb_build_object('slot', p_slot, 'photo', p_photo));
  exception when unique_violation then
    return 'taken';
  end;
  return 'ok';
end $$;
grant execute on function public.claim_slot(text, text, int, text, text) to anon, authenticated;
