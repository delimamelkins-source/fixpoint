-- ============================================================
-- BarangayFix: Barangay Streetlight & Road Issue Reporter
-- 6 Normalized Tables (3NF) + M:N Junction + Triggers + View + RLS
-- ============================================================

-- 1. PROFILES (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text,
  role text not null default 'resident' check (role in ('resident', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. PUROKS (Barangay zones)
create table public.puroks (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) >= 2),
  zone_leader text,
  created_at timestamptz not null default now()
);

-- Link residents' optional home purok & street address (3NF)
alter table public.profiles
  add column purok_id bigint references public.puroks(id) on delete set null,
  add column street_address text;

-- 3. ISSUE CATEGORIES
create table public.issue_categories (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) >= 2),
  description text,
  created_at timestamptz not null default now()
);

-- 4. ISSUE REPORTS (Core entity)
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (resolved_at is null or resolved_at >= created_at)
);

-- 5. TAGS (Hazard / descriptive labels)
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

-- Helpful indexes for search & filters
create index idx_issue_reports_user_id on public.issue_reports(user_id);
create index idx_issue_reports_purok_id on public.issue_reports(purok_id);
create index idx_issue_reports_category_id on public.issue_reports(category_id);
create index idx_issue_reports_status on public.issue_reports(status);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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

create or replace function public.handle_report_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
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

-- Column-level guard triggers (blocks direct REST API tampering by residents)
create or replace function public.guard_report_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_admin() then
    new.status := old.status;
    new.admin_notes := old.admin_notes;
    new.user_id := old.user_id;
    new.resolved_at := old.resolved_at;
  end if;
  return new;
end;
$$;

create trigger guard_report_fields
  before update on public.issue_reports
  for each row execute function public.guard_report_fields();

create or replace function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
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
-- ROW LEVEL SECURITY (Enabled on ALL 6 Tables)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.puroks enable row level security;
alter table public.issue_categories enable row level security;
alter table public.issue_reports enable row level security;
alter table public.tags enable row level security;
alter table public.report_tags enable row level security;

revoke all on all tables in schema public from anon;
revoke all on public.v_dashboard_kpis from anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy "Users view own profile or admin views all"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

create policy "Users update own profile without escalating role"
  on public.profiles for update to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = id and role = 'resident')
  );

create policy "Authenticated users read puroks"
  on public.puroks for select to authenticated
  using (true);

create policy "Admins manage puroks"
  on public.puroks for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Authenticated users read categories"
  on public.issue_categories for select to authenticated
  using (true);

create policy "Admins manage categories"
  on public.issue_categories for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Authenticated users read tags"
  on public.tags for select to authenticated
  using (true);

create policy "Admins manage tags"
  on public.tags for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Residents view own reports, admins view all"
  on public.issue_reports for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "Residents insert own reports"
  on public.issue_reports for insert to authenticated
  with check (
    auth.uid() = user_id
    and (public.is_admin() or status = 'reported')
  );

create policy "Residents update own pending reports, admins update all"
  on public.issue_reports for update to authenticated
  using (
    public.is_admin()
    or (auth.uid() = user_id and status = 'reported')
  )
  with check (
    public.is_admin()
    or (auth.uid() = user_id and status = 'reported')
  );

create policy "Residents delete own pending reports, admins delete all"
  on public.issue_reports for delete to authenticated
  using (
    public.is_admin()
    or (auth.uid() = user_id and status = 'reported')
  );

create policy "View tags of visible reports"
  on public.report_tags for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.issue_reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

create policy "Insert tags on own pending reports or admin"
  on public.report_tags for insert to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1 from public.issue_reports r
      where r.id = report_id and r.user_id = auth.uid() and r.status = 'reported'
    )
  );

create policy "Delete tags on own pending reports or admin"
  on public.report_tags for delete to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.issue_reports r
      where r.id = report_id and r.user_id = auth.uid() and r.status = 'reported'
    )
  );
