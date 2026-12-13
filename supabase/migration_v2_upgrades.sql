-- ============================================================
-- Migration v2: Announcements, Proof-of-Fix Photo, & Public Reports RPC
-- Safe to run once in Supabase SQL Editor (0 Security/Perf warnings)
-- ============================================================

-- 1. Add Proof-of-Fix photo path to issue_reports
alter table public.issue_reports
  add column if not exists resolved_photo_path text;

-- Update guard_report_fields trigger so residents cannot tamper with resolved_photo_path
create or replace function public.guard_report_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_admin() then
    new.status := old.status;
    new.admin_notes := old.admin_notes;
    new.user_id := old.user_id;
    new.resolved_at := old.resolved_at;
    new.resolved_photo_path := old.resolved_photo_path;
  end if;
  return new;
end;
$$;

-- Allow residents to view Proof-of-Fix photos uploaded by admins for reports they own
-- (Admin uploads proof-of-fix under 'resolved/<report_id>/<filename>')
drop policy if exists "Admins upload proof of fix photos" on storage.objects;
create policy "Admins upload proof of fix photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'issue-photos'
    and (storage.foldername(name))[1] = 'resolved'
    and (select public.is_admin())
  );

drop policy if exists "View proof of fix photos for own reports or admin" on storage.objects;
create policy "View proof of fix photos for own reports or admin"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'issue-photos'
    and (storage.foldername(name))[1] = 'resolved'
    and (
      (select public.is_admin())
      or exists (
        select 1 from public.issue_reports r
        where r.resolved_photo_path = name
          and r.user_id = (select auth.uid())
      )
    )
  );

-- 2. BARANGAY ANNOUNCEMENTS TABLE (8th normalized 3NF table)
create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  content text not null check (char_length(trim(content)) >= 5),
  category text not null default 'advisory' check (category in ('advisory', 'maintenance', 'event', 'emergency')),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_announcements_author_id on public.announcements(author_id);

alter table public.announcements enable row level security;

-- Public & signed-in users can read barangay announcements; only Admins can write
grant select on public.announcements to anon, authenticated;

drop policy if exists "Anyone can read barangay announcements" on public.announcements;
create policy "Anyone can read barangay announcements"
  on public.announcements for select to anon, authenticated
  using (true);

drop policy if exists "Admins insert announcements" on public.announcements;
create policy "Admins insert announcements"
  on public.announcements for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins update announcements" on public.announcements;
create policy "Admins update announcements"
  on public.announcements for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete announcements" on public.announcements;
create policy "Admins delete announcements"
  on public.announcements for delete to authenticated
  using ((select public.is_admin()));

-- 3. PUBLIC-FACING COMMUNITY REPORTS FUNCTION (Privacy-safe: zero phone/email/user_id leaked)
create or replace function public.get_public_reports()
returns table (
  id bigint,
  title text,
  landmark text,
  description text,
  severity text,
  status text,
  admin_notes text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz,
  resolved_at timestamptz,
  purok_name text,
  category_name text,
  tags text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.title,
    r.landmark,
    r.description,
    r.severity,
    r.status,
    r.admin_notes,
    r.latitude,
    r.longitude,
    r.created_at,
    r.resolved_at,
    p.name as purok_name,
    c.name as category_name,
    coalesce(
      (
        select array_agg(t.name order by t.name)
        from public.report_tags rt
        join public.tags t on t.id = rt.tag_id
        where rt.report_id = r.id
      ),
      '{}'::text[]
    ) as tags
  from public.issue_reports r
  join public.puroks p on p.id = r.purok_id
  join public.issue_categories c on c.id = r.category_id
  where r.status <> 'rejected'
  order by r.created_at desc;
$$;

grant execute on function public.get_public_reports() to anon, authenticated;

-- 4. Seed 3 realistic Barangay Matiao announcements (only if table is empty)
do $$
declare
  v_admin_id uuid;
begin
  select id into v_admin_id from public.profiles where role = 'admin' limit 1;
  if v_admin_id is not null and not exists (select 1 from public.announcements) then
    insert into public.announcements (author_id, title, content, category, is_pinned) values
      (
        v_admin_id,
        'Scheduled Streetlight Maintenance Along Purok Dalisay & Purok Interco',
        'Our Barangay Matiao electrical crew will replace busted LED bulbs and inspect leaning lamp posts this Friday from 8:00 AM to 4:00 PM. Expect brief lane slowdowns near Matiao Covered Court.',
        'maintenance',
        true
      ),
      (
        v_admin_id,
        'Drainage Declogging & Clean-Up Drive',
        'Residents of Purok Mabungahon, Purok Pagkakaisa 1–3, and Purok Bagong Umaga are invited to join our Saturday morning canal declogging drive starting 6:30 AM at the Barangay Hall.',
        'event',
        false
      ),
      (
        v_admin_id,
        'Barangay Matiao Emergency & Street Hazard Hotline',
        'For urgent exposed electrical wires or fallen trees blocking roads, please file a High-Severity report on Flare or call Matiao Barangay Hall at (087) 388-4767.',
        'advisory',
        false
      );
  end if;
end $$;
