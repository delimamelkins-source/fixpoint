-- ============================================================
-- Migration: Security Hardening (Defense-in-Depth)
-- Run once in Supabase SQL Editor
-- ============================================================

-- 1. Tighten search_path on all functions (clears Supabase Security Advisor warnings)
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

-- 2. Column-level guard triggers (blocks direct REST API tampering by residents)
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

drop trigger if exists guard_report_fields on public.issue_reports;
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

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- 3. Revoke anonymous access on all public tables, view & security definer functions
revoke all on all tables in schema public from anon;
revoke all on public.v_dashboard_kpis from anon;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
