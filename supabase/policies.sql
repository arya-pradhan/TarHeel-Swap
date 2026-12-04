-- Run in the Supabase SQL editor after `npm run db:migrate` and after creating both buckets.
-- Safe to re-run.

-- RLS on every table. Drizzle connects as the postgres role, which bypasses RLS,
-- so the API is unaffected; this only blocks direct access with the public anon key.
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.saved_listings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Realtime only delivers rows the subscriber can SELECT, so participants need read access.
drop policy if exists "Participants can read their conversations" on public.conversations;
create policy "Participants can read their conversations"
  on public.conversations for select to authenticated
  using (auth.uid() in (buyer_id, seller_id));

drop policy if exists "Participants can read their messages" on public.messages;
create policy "Participants can read their messages"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and auth.uid() in (c.buyer_id, c.seller_id)
    )
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- Storage: logged-in users can upload and delete only inside their own {auth.uid()}/ folder.
-- Both buckets are public, so anyone can view files by URL. The SELECT policy is still needed
-- because storage.remove() looks the files up first and silently deletes nothing without it.
drop policy if exists "Users read their own folder" on storage.objects;
create policy "Users read their own folder"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users upload to their own folder" on storage.objects;
create policy "Users upload to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete from their own folder" on storage.objects;
create policy "Users delete from their own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
