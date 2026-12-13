-- ============================================================
-- Flare: Barangay Matiao Streetlight & Road Issue Reporter
-- Complete Runnable Schema for Appendix A (8 Normalized 3NF Tables)
-- Includes: PK/FK/UNIQUE/CHECK, Indexes, Triggers, View, RPC, RLS, Storage
-- ============================================================

-- 1. PROFILES (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text,
  role text not null default 'resident' check (role in ('resident', 'admin')),
  street_address text,
  created_at timestamptz not null default now()
);

-- 2. PUROKS (Barangay Matiao zones)
create table public.puroks (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) >= 2),
  zone_leader text,
  created_at timestamptz not null default now()
);

-- Link optional home purok on profiles (3NF FK)
alter table public.profiles
  add column purok_id bigint references public.puroks(id) on delete set null;

-- 3. ISSUE CATEGORIES
create table public.issue_categories (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) >= 2),
  description text,
  created_at timestamptz not null default now()
);

-- 4. ISSUE REPORTS (Core transactional table)
create table public.issue_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  purok_id bigint not null references public.puroks(id) on delete restrict,
  category_id bigint not null references public.issue_categories(id) on delete restrict,
  title text not null check (char_length(trim(title)) >= 3),
  landmark text not null check (char_length(trim(landmark)) >= 2),
  description text not null check (char_length(trim(description)) >= 5),
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  status text not null default 'reported' check (status in ('reported', 'verified', 'in_progress', 'resolved', 'rejected')),
  admin_notes text,
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  photo_path text,
  resolved_photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (resolved_at is null or resolved_at >= created_at)
);

-- 5. TAGS (Hazard labels)
create table public.tags (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) >= 2)
);

-- 6. REPORT_TAGS (True M:N Junction Table)
create table public.report_tags (
  report_id bigint not null references public.issue_reports(id) on delete cascade,
  tag_id bigint not null references public.tags(id) on delete restrict,
  primary key (report_id, tag_id)
);

-- 7. NOTIFICATIONS (Real-time resident status updates)
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  report_id bigint not null references public.issue_reports(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  message text not null check (char_length(trim(message)) >= 2),
  status_snapshot text not null check (status_snapshot in ('reported', 'verified', 'in_progress', 'resolved', 'rejected')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 8. ANNOUNCEMENTS (Barangay Matiao news & advisories)
create table public.announcements (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  content text not null check (char_length(trim(content)) >= 5),
  category text not null default 'advisory' check (category in ('advisory', 'maintenance', 'event', 'emergency')),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- Covering Foreign Key & Filter Indexes
create index idx_profiles_purok_id on public.profiles(purok_id);
create index idx_issue_reports_user_id on public.issue_reports(user_id);
create index idx_issue_reports_purok_id on public.issue_reports(purok_id);
create index idx_issue_reports_category_id on public.issue_reports(category_id);
create index idx_issue_reports_status on public.issue_reports(status);
create index idx_report_tags_tag_id on public.report_tags(tag_id);
create index idx_notifications_user_id on public.notifications(user_id);
create index idx_notifications_report_id on public.notifications(report_id);
create index idx_announcements_author_id on public.announcements(author_id);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Helper: check if current authenticated user is an admin
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Trigger 1: Auto-create resident profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data->>'phone'), ''),
    'resident'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger 2: Auto-update updated_at and resolved_at timestamps
create or replace function public.handle_report_timestamps()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status = 'resolved' and old.status is distinct from 'resolved' then
    new.resolved_at := now();
  elsif new.status <> 'resolved' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

create trigger on_issue_report_updated
  before update on public.issue_reports
  for each row execute function public.handle_report_timestamps();

-- Trigger 3 & 4: Column-level security guard triggers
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

create trigger guard_report_fields
  before update on public.issue_reports
  for each row execute function public.guard_report_fields();

create or replace function public.guard_profile_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create trigger guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Trigger 5: Guard notifications so users can only toggle is_read
create or replace function public.guard_notification_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.user_id := old.user_id;
  new.report_id := old.report_id;
  new.title := old.title;
  new.message := old.message;
  new.status_snapshot := old.status_snapshot;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger guard_notification_update
  before update on public.notifications
  for each row execute function public.guard_notification_update();

-- Trigger 6: Auto-create resident notification when Admin updates report status
create or replace function public.notify_resident_on_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_title text;
  v_message text;
begin
  if new.status is distinct from old.status then
    case new.status
      when 'verified' then
        v_title := 'Report Verified';
        v_message := 'Barangay Matiao has verified your report "' || new.title || '" and queued it for action.';
      when 'in_progress' then
        v_title := 'Repair Crew On The Way';
        v_message := 'Barangay Matiao is currently fixing "' || new.title || '".';
      when 'resolved' then
        v_title := 'Issue Fixed!';
        v_message := 'Good news! Your report "' || new.title || '" has been marked as Resolved.';
      when 'rejected' then
        v_title := 'Report Update';
        v_message := 'Your report "' || new.title || '" was marked as Rejected.';
      else
        v_title := 'Report Status Updated';
        v_message := 'Your report "' || new.title || '" status changed to ' || new.status || '.';
    end case;

    if new.admin_notes is not null and length(trim(new.admin_notes)) > 0 then
      v_message := v_message || ' Note: ' || trim(new.admin_notes);
    end if;

    insert into public.notifications (user_id, report_id, title, message, status_snapshot)
    values (new.user_id, new.id, v_title, v_message, new.status);
  end if;
  return new;
end;
$$;

create trigger on_issue_status_notify
  after update on public.issue_reports
  for each row execute function public.notify_resident_on_status_change();

-- ============================================================
-- SQL VIEW: Real-Time KPI Dashboard (RLS-safe via security_invoker)
-- ============================================================
create or replace view public.v_dashboard_kpis
with (security_invoker = true) as
select
  count(*)::int as total_reports,
  count(*) filter (where status in ('reported', 'verified'))::int as open_reports,
  count(*) filter (where status = 'in_progress')::int as in_progress_reports,
  count(*) filter (where severity = 'high' and status not in ('resolved', 'rejected'))::int as high_severity_open,
  count(*) filter (
    where status = 'resolved'
      and resolved_at >= date_trunc('month', now())
  )::int as resolved_this_month
from public.issue_reports;

-- ============================================================
-- PRIVACY-SAFE PUBLIC RPC: Community Reports Board (Zero PII)
-- ============================================================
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
language sql stable security definer set search_path = '' as $$
  select
    r.id, r.title, r.landmark, r.description, r.severity, r.status,
    r.admin_notes, r.latitude, r.longitude, r.created_at, r.resolved_at,
    p.name as purok_name,
    c.name as category_name,
    coalesce(
      (select array_agg(t.name order by t.name)
       from public.report_tags rt
       join public.tags t on t.id = rt.tag_id
       where rt.report_id = r.id),
      '{}'::text[]
    ) as tags
  from public.issue_reports r
  join public.puroks p on p.id = r.purok_id
  join public.issue_categories c on c.id = r.category_id
  where r.status <> 'rejected'
  order by r.created_at desc;
$$;

-- ============================================================
-- ROW LEVEL SECURITY (Enabled on ALL 8 Tables, InitPlan-Optimized)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.puroks enable row level security;
alter table public.issue_categories enable row level security;
alter table public.issue_reports enable row level security;
alter table public.tags enable row level security;
alter table public.report_tags enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;

revoke all on all tables in schema public from anon;
revoke all on public.v_dashboard_kpis from anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.notify_resident_on_status_change() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant select on public.announcements to anon, authenticated;
grant execute on function public.get_public_reports() to anon, authenticated;

-- PROFILES
create policy "Users view own profile or admin views all"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

create policy "Users update own profile without escalating role"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()))
  with check ((select public.is_admin()) or ((select auth.uid()) = id and role = 'resident'));

-- PUROKS
create policy "Authenticated users read puroks"
  on public.puroks for select to authenticated using (true);
create policy "Admins insert puroks"
  on public.puroks for insert to authenticated with check ((select public.is_admin()));
create policy "Admins update puroks"
  on public.puroks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete puroks"
  on public.puroks for delete to authenticated using ((select public.is_admin()));

-- ISSUE_CATEGORIES
create policy "Authenticated users read categories"
  on public.issue_categories for select to authenticated using (true);
create policy "Admins insert categories"
  on public.issue_categories for insert to authenticated with check ((select public.is_admin()));
create policy "Admins update categories"
  on public.issue_categories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete categories"
  on public.issue_categories for delete to authenticated using ((select public.is_admin()));

-- TAGS
create policy "Authenticated users read tags"
  on public.tags for select to authenticated using (true);
create policy "Admins insert tags"
  on public.tags for insert to authenticated with check ((select public.is_admin()));
create policy "Admins update tags"
  on public.tags for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete tags"
  on public.tags for delete to authenticated using ((select public.is_admin()));

-- ISSUE_REPORTS
create policy "Residents view own reports, admins view all"
  on public.issue_reports for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

create policy "Residents insert own reports"
  on public.issue_reports for insert to authenticated
  with check ((select auth.uid()) = user_id and ((select public.is_admin()) or status = 'reported'));

create policy "Residents update own pending reports, admins update all"
  on public.issue_reports for update to authenticated
  using ((select public.is_admin()) or ((select auth.uid()) = user_id and status = 'reported'))
  with check ((select public.is_admin()) or ((select auth.uid()) = user_id and status = 'reported'));

create policy "Residents delete own pending reports, admins delete all"
  on public.issue_reports for delete to authenticated
  using ((select public.is_admin()) or ((select auth.uid()) = user_id and status = 'reported'));

-- REPORT_TAGS
create policy "View tags of visible reports"
  on public.report_tags for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.issue_reports r where r.id = report_id and r.user_id = (select auth.uid()))
  );

create policy "Insert tags on own pending reports or admin"
  on public.report_tags for insert to authenticated
  with check (
    (select public.is_admin())
    or exists (select 1 from public.issue_reports r where r.id = report_id and r.user_id = (select auth.uid()) and r.status = 'reported')
  );

create policy "Delete tags on own pending reports or admin"
  on public.report_tags for delete to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.issue_reports r where r.id = report_id and r.user_id = (select auth.uid()) and r.status = 'reported')
  );

-- NOTIFICATIONS
create policy "Users view own notifications"
  on public.notifications for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users mark own notifications read"
  on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete own notifications"
  on public.notifications for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ANNOUNCEMENTS
create policy "Anyone can read barangay announcements"
  on public.announcements for select to anon, authenticated
  using (true);

create policy "Admins insert announcements"
  on public.announcements for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins update announcements"
  on public.announcements for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Admins delete announcements"
  on public.announcements for delete to authenticated
  using ((select public.is_admin()));

-- ============================================================
-- PRIVATE STORAGE BUCKET & REALTIME PUBLICATION
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('issue-photos', 'issue-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880;

create policy "Residents upload photos to own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'issue-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Admins upload proof of fix photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'issue-photos'
    and (storage.foldername(name))[1] = 'resolved'
    and (select public.is_admin())
  );

create policy "Residents view own photos or admin views all"
  on storage.objects for select to authenticated
  using (bucket_id = 'issue-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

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

create policy "Residents delete own photos or admin deletes any"
  on storage.objects for delete to authenticated
  using (bucket_id = 'issue-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

alter publication supabase_realtime add table public.notifications;
