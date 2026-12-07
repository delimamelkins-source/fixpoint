-- ============================================================
-- Migration: Secure Private Photo Evidence Upload (Supabase Storage)
-- Private bucket + strict Storage RLS + signed URLs (no public bucket!)
-- ============================================================

-- 1. Store private storage object path on issue_reports
alter table public.issue_reports
  add column if not exists photo_path text;

-- 2. Create PRIVATE storage bucket (5 MB max, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'issue-photos',
  'issue-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- 3. Strict Storage RLS policies (folder-scoped to user_id + Admin access)
drop policy if exists "Residents upload photos to own folder" on storage.objects;
create policy "Residents upload photos to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'issue-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Residents view own photos or admin views all" on storage.objects;
create policy "Residents view own photos or admin views all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'issue-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );

drop policy if exists "Residents delete own photos or admin deletes any" on storage.objects;
create policy "Residents delete own photos or admin deletes any"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'issue-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );
