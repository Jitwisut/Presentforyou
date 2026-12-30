-- Reviews written by people who really sent a gift. One per gift, shown only after an admin has read it.
-- A review belongs to its gift: deleting the gift or the account deletes the review too.

create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  gift_id      uuid not null unique references public.gifts(id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  body         text not null check (char_length(body) between 10 and 600),
  display_name text not null check (char_length(display_name) between 1 and 40),
  status       text not null default 'pending' check (status in ('pending', 'published', 'hidden')),
  -- why it is not shown; a low rating is not one of the reasons
  reason       text check (reason in ('personal', 'abusive', 'spam', 'unrelated')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint review_reason check ((status = 'hidden') = (reason is not null))
);
create index reviews_shown on public.reviews(created_at desc) where status = 'published';
create index reviews_status on public.reviews(status, updated_at desc);

alter table public.reviews enable row level security;
-- the sender sees and deletes their own; writing goes through submit_review, everybody else reads public_reviews
create policy reviews_owner_select on public.reviews for select to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
create policy reviews_owner_delete on public.reviews for delete to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
-- service_role too: admins may change only what is shown, never the words or the stars
revoke all on public.reviews from public, anon, authenticated, service_role;
grant select, delete on public.reviews to authenticated;
grant select on public.reviews to service_role;
grant update (status, reason) on public.reviews to service_role;

-- Writes or rewrites the review of a gift the caller has sent. New words always wait for an admin again.
create function public.submit_review(p_gift uuid, p_rating int, p_body text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.reviews;
begin
  if not exists (select 1 from gifts where id = p_gift and owner_id = auth.uid() and status = 'sent') then
    raise exception 'not_found';
  end if;
  insert into reviews as old (gift_id, rating, body, display_name)
    values (p_gift, p_rating, btrim(p_body), btrim(p_name))
  on conflict (gift_id) do update set
    rating = excluded.rating, body = excluded.body, display_name = excluded.display_name,
    status = 'pending', reason = null, updated_at = clock_timestamp()
  returning * into r;
  return to_jsonb(r);
end $$;

-- What visitors see: every published review counts in the average, whatever its rating.
create function public.public_reviews(p_limit int default 100) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total', (select count(*) from reviews where status = 'published'),
    'average', (select round(avg(rating), 1) from reviews where status = 'published'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'type', x.type, 'rating', x.rating, 'body', x.body,
                                          'name', x.display_name, 'date', x.created_at) order by x.created_at desc)
      from (select r.*, g.type from reviews r join gifts g on g.id = r.gift_id
            where r.status = 'published' order by r.created_at desc
            limit least(greatest(coalesce(p_limit, 100), 1), 100)) x), '[]'::jsonb));
$$;

revoke all on function public.submit_review(uuid, int, text, text), public.public_reviews(int) from public, anon, authenticated;
grant execute on function public.submit_review(uuid, int, text, text) to authenticated;
grant execute on function public.public_reviews(int) to anon, authenticated, service_role;
