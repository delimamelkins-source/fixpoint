-- ============================================================
-- Migration: Performance Advisor Optimization (0 Warnings!)
-- 1. Wraps auth.uid() & is_admin() in (select ...) for InitPlan caching
-- 2. Splits overlapping lookup table RLS policies (no multiple permissive)
-- 3. Adds covering FK index on report_tags(tag_id) & profiles(purok_id)
-- ============================================================

-- 0. Ensure profile & map columns exist first (safe if already added)
alter table public.profiles
  add column if not exists purok_id bigint references public.puroks(id) on delete set null,
  add column if not exists street_address text;

alter table public.issue_reports
  add column if not exists latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  add column if not exists longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180));

-- 1. Covering FK indexes
create index if not exists idx_report_tags_tag_id on public.report_tags(tag_id);
create index if not exists idx_profiles_purok_id on public.profiles(purok_id);

-- 2. Optimize PROFILES policies
drop policy if exists "Users view own profile or admin views all" on public.profiles;
create policy "Users view own profile or admin views all"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

drop policy if exists "Users update own profile without escalating role" on public.profiles;
create policy "Users update own profile without escalating role"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()))
  with check (
    (select public.is_admin())
    or ((select auth.uid()) = id and role = 'resident')
  );

-- 3. Fix overlapping policies on PUROKS (SELECT for all auth; INSERT/UPDATE/DELETE for admin)
drop policy if exists "Admins manage puroks" on public.puroks;
create policy "Admins insert puroks"
  on public.puroks for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins update puroks"
  on public.puroks for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins delete puroks"
  on public.puroks for delete to authenticated
  using ((select public.is_admin()));

-- 4. Fix overlapping policies on ISSUE_CATEGORIES
drop policy if exists "Admins manage categories" on public.issue_categories;
create policy "Admins insert categories"
  on public.issue_categories for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins update categories"
  on public.issue_categories for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins delete categories"
  on public.issue_categories for delete to authenticated
  using ((select public.is_admin()));

-- 5. Fix overlapping policies on TAGS
drop policy if exists "Admins manage tags" on public.tags;
create policy "Admins insert tags"
  on public.tags for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins update tags"
  on public.tags for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins delete tags"
  on public.tags for delete to authenticated
  using ((select public.is_admin()));

-- 6. Optimize ISSUE_REPORTS policies
drop policy if exists "Residents view own reports, admins view all" on public.issue_reports;
create policy "Residents view own reports, admins view all"
  on public.issue_reports for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Residents insert own reports" on public.issue_reports;
create policy "Residents insert own reports"
  on public.issue_reports for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and ((select public.is_admin()) or status = 'reported')
  );

drop policy if exists "Residents update own pending reports, admins update all" on public.issue_reports;
create policy "Residents update own pending reports, admins update all"
  on public.issue_reports for update to authenticated
  using (
    (select public.is_admin())
    or ((select auth.uid()) = user_id and status = 'reported')
  )
  with check (
    (select public.is_admin())
    or ((select auth.uid()) = user_id and status = 'reported')
  );

drop policy if exists "Residents delete own pending reports, admins delete all" on public.issue_reports;
create policy "Residents delete own pending reports, admins delete all"
  on public.issue_reports for delete to authenticated
  using (
    (select public.is_admin())
    or ((select auth.uid()) = user_id and status = 'reported')
  );

-- 7. Optimize REPORT_TAGS policies
drop policy if exists "View tags of visible reports" on public.report_tags;
create policy "View tags of visible reports"
  on public.report_tags for select to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.issue_reports r
      where r.id = report_id and r.user_id = (select auth.uid())
    )
  );

drop policy if exists "Insert tags on own pending reports or admin" on public.report_tags;
create policy "Insert tags on own pending reports or admin"
  on public.report_tags for insert to authenticated
  with check (
    (select public.is_admin())
    or exists (
      select 1 from public.issue_reports r
      where r.id = report_id and r.user_id = (select auth.uid()) and r.status = 'reported'
    )
  );

drop policy if exists "Delete tags on own pending reports or admin" on public.report_tags;
create policy "Delete tags on own pending reports or admin"
  on public.report_tags for delete to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.issue_reports r
      where r.id = report_id and r.user_id = (select auth.uid()) and r.status = 'reported'
    )
  );
