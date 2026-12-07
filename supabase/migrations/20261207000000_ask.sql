-- บอกรัก (ask): the recipient's answer to the final question, with a few numbers for the sender
-- (how many times they tried to press "No", how long they thought, quiz picks), and an optional
-- reaction clip from the recipient's front camera that only the sender can watch, only while the link lives.

create table public.answers (
  gift_id     uuid primary key references public.gifts(id) on delete cascade,
  no_attempts int not null default 0 check (no_attempts between 0 and 999),
  think_ms    int not null default 0 check (think_ms between 0 and 86400000),
  -- the choice index the recipient picked on each quiz page, in order
  quiz        jsonb not null default '[]'::jsonb check (jsonb_typeof(quiz) = 'array' and pg_column_size(quiz) < 1000),
  clip_path   text check (char_length(clip_path) <= 200),
  seen        boolean not null default false,
  answered_at timestamptz not null default now()
);

alter table public.answers enable row level security;
create policy answers_owner_select on public.answers for select to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
create policy answers_owner_update on public.answers for update to authenticated
  using (exists (select 1 from public.gifts g where g.id = gift_id and g.owner_id = auth.uid()));
revoke all on public.answers from anon, authenticated;
grant select on public.answers to authenticated;
grant update (seen) on public.answers to authenticated;

-- Recipient presses "Yes". First real answer wins; the sender previewing their own link records nothing.
create or replace function public.answer_gift(p_slug text, p_no_attempts int, p_think_ms int, p_quiz jsonb default '[]'::jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare g public.gifts; v_quiz jsonb;
begin
  select * into g from gifts where slug = p_slug and status = 'sent' and type = 'ask';
  if not found then return 'not_found'; end if;
  if g.unlock_at > now() then return 'locked'; end if;
  if g.expires_at < now() then return 'expired'; end if;
  if g.owner_id = auth.uid() then return 'preview'; end if;
  v_quiz := case when jsonb_typeof(p_quiz) = 'array' and jsonb_array_length(p_quiz) <= 12
                      and pg_column_size(p_quiz) < 1000 then p_quiz else '[]'::jsonb end;
  insert into answers(gift_id, no_attempts, think_ms, quiz)
  values (g.id, least(greatest(coalesce(p_no_attempts, 0), 0), 999),
          least(greatest(coalesce(p_think_ms, 0), 0), 86400000), v_quiz)
  on conflict (gift_id) do nothing;
  return case when found then 'ok' else 'already' end;
end $$;

-- ---------------------------------------------------------------- reaction clips (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ask-clips', 'ask-clips', false, 12582912, array['video/webm', 'video/mp4'])
on conflict (id) do nothing;

-- A clip may only be uploaded for a gift that is open right now, has been answered and has no clip yet.
create or replace function public.clip_upload_ok(p_slug text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from gifts g join answers a on a.gift_id = g.id
     where g.slug = p_slug and g.type = 'ask' and g.status = 'sent'
       and g.unlock_at <= now() and g.expires_at > now() and a.clip_path is null);
$$;
grant execute on function public.clip_upload_ok(text) to authenticated;

-- path: <uploader uid>/<gift slug>/<uuid>.<ext>
create policy ask_clips_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'ask-clips'
              and (storage.foldername(name))[1] = auth.uid()::text
              and public.clip_upload_ok((storage.foldername(name))[2]));
-- only the gift's owner, and only until the link expires
create policy ask_clips_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'ask-clips' and exists (
    select 1 from public.answers a join public.gifts g on g.id = a.gift_id
     where a.clip_path = name and g.owner_id = auth.uid() and g.expires_at > now()));
create policy ask_clips_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'ask-clips' and exists (
    select 1 from public.answers a join public.gifts g on g.id = a.gift_id
     where a.clip_path = name and g.owner_id = auth.uid()));

-- After uploading, the recipient links the clip to the answer (the object must really exist).
create or replace function public.attach_clip(p_slug text, p_path text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  if auth.uid() is null then return false; end if;
  select * into g from gifts where slug = p_slug and type = 'ask' and status = 'sent';
  if not found or g.unlock_at > now() or g.expires_at < now() then return false; end if;
  if p_path is null
     or p_path !~ ('^' || auth.uid()::text || '/' || p_slug || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webm|mp4)$')
     or not exists (select 1 from storage.objects o where o.bucket_id = 'ask-clips' and o.name = p_path) then
    return false;
  end if;
  update answers set clip_path = p_path, seen = false where gift_id = g.id and clip_path is null;
  return found;
end $$;

-- Owner (or the cleanup job) forgets a clip after deleting the file through the Storage API.
create or replace function public.forget_clip(p_gift uuid)
returns void language sql security definer set search_path = public as $$
  update answers a set clip_path = null
   from gifts g where g.id = a.gift_id and a.gift_id = p_gift and g.owner_id = auth.uid();
$$;

revoke all on function public.answer_gift(text, int, int, jsonb), public.attach_clip(text, text), public.forget_clip(uuid) from public;
grant execute on function public.answer_gift(text, int, int, jsonb) to anon, authenticated;
grant execute on function public.attach_clip(text, text), public.forget_clip(uuid) to authenticated;
