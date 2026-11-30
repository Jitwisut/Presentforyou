-- Showcase thumbnails are stored as a storage path (not a URL), so the public grid can only ever show
-- an image the owner actually uploaded into their own folder of our bucket.

update public.cake_showcase
   set thumb = substring(thumb from '/storage/v1/object/public/gift-media/(.*)$')
 where thumb ~ '^https?://';

create or replace function public.showcase_publish(p_gift uuid, p_title text, p_thumb text)
returns uuid language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into g from gifts where id = p_gift and owner_id = auth.uid() and type = 'cake';
  if not found then raise exception 'not_found'; end if;
  if char_length(btrim(coalesce(p_title, ''))) = 0 then raise exception 'bad_title'; end if;
  -- "<own uid>/<uuid>.png" and the object must really exist in the gift-media bucket
  if p_thumb is null
     or p_thumb !~ ('^' || auth.uid()::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$')
     or not exists (select 1 from storage.objects o where o.bucket_id = 'gift-media' and o.name = p_thumb) then
    raise exception 'bad_thumb';
  end if;
  insert into cake_showcase(gift_id, owner_id, title, design, thumb)
  values (g.id, g.owner_id, left(btrim(p_title), 40), showcase_clean(g.payload), p_thumb)
  on conflict (gift_id) do update
    set title = excluded.title, design = excluded.design, thumb = excluded.thumb, updated_at = now()
  returning id into v_id;
  return v_id;
end $$;
