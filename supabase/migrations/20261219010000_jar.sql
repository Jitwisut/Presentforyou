-- "ขวดโหลเปิดเมื่อ…" (jar): one gift holding up to 12 letters, each with its own optional unlock time.
-- The jar uses the normal packages (Starter 1 h / Lover 15 d / Forever 30 d), so no payment changes are needed.
--
-- payload = { from, to, intro, glass, lid, letters: [{ id, label, color, text, photo, voice, unlockAt }] }
-- unlockAt is '' for "open now", else an ISO timestamp.

alter table public.gifts
  drop constraint gifts_type_check,
  add constraint gifts_type_check check (type in
    ('bouquet','cake','crochet','photobooth','ask','christmas','snowglobe','card','jar'));

-- Letters that are still locked reach the recipient as metadata only (id, label, colour, unlock time).
-- Their text, photo and voice URLs never leave the database before the server clock passes unlockAt.
create or replace function public.jar_visible(p jsonb) returns jsonb
language sql stable set search_path = public as $$
  select case when jsonb_typeof(p->'letters') = 'array' then
    jsonb_set(p, '{letters}', coalesce((
      select jsonb_agg(
        case when nullif(l->>'unlockAt','') is not null and (l->>'unlockAt')::timestamptz > now()
          then jsonb_build_object('id', l->'id', 'label', l->'label', 'color', l->'color',
                                  'unlockAt', l->'unlockAt', 'locked', true)
          else l end
        order by ord)
      from jsonb_array_elements(p->'letters') with ordinality as t(l, ord)
    ), '[]'::jsonb))
  else p end;
$$;

-- Same body as the latest open_gift (20261212000000_ask_payments.sql); only the payload is filtered for jars.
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
    'payload', case when g.type = 'jar' then jar_visible(g.payload) else g.payload end,
    'ask_plan', g.ask_plan, 'sender_name', g.sender_name,
    'recipient_name', g.recipient_name, 'expires_at', g.expires_at, 'group_mode', g.group_mode,
    'unlock_at', g.unlock_at, 'server_now', now(),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'message', c.message, 'flower', c.flower)
                                                order by c.created_at)
                               from contributions c where c.gift_id = g.id), '[]'::jsonb));
end $$;

-- A letter can only be locked for as long as the link lives: after expires_at the whole gift is gone,
-- so a later unlockAt would silently never open. Runs on every write, because the sender may keep editing a
-- sent jar until the recipient opens it.
create or replace function public.jar_check() returns trigger language plpgsql as $$
declare l jsonb; n int := 0; t timestamptz; v_expires timestamptz;
begin
  if new.type <> 'jar' then return new; end if;
  if jsonb_typeof(new.payload->'letters') <> 'array' then raise exception 'jar_letters_invalid'; end if;
  v_expires := case when tg_op = 'UPDATE' and old.status = 'sent' then old.expires_at else new.expires_at end;
  for l in select * from jsonb_array_elements(new.payload->'letters') loop
    n := n + 1;
    if jsonb_typeof(l) <> 'object' then raise exception 'jar_letters_invalid'; end if;
    if nullif(l->>'unlockAt','') is not null then
      begin
        t := (l->>'unlockAt')::timestamptz;
      exception when others then
        raise exception 'jar_letters_invalid';
      end;
      if new.status = 'sent' and v_expires is not null and t > v_expires then
        raise exception 'jar_unlock_after_expiry';
      end if;
    end if;
  end loop;
  if n > 12 then raise exception 'jar_letters_invalid'; end if;
  return new;
end $$;

create trigger jar_check before insert or update on public.gifts
  for each row execute function public.jar_check();
