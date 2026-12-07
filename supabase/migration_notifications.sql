-- ============================================================
-- Migration: Real-Time Resident Notifications + Auto-Status Trigger
-- Safe to run once in Supabase SQL Editor (0 Security/Perf warnings)
-- ============================================================

-- 1. NOTIFICATIONS TABLE (7th normalized table in 3NF)
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  report_id bigint not null references public.issue_reports(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  message text not null check (char_length(trim(message)) >= 2),
  status_snapshot text not null check (status_snapshot in ('reported', 'verified', 'in_progress', 'resolved', 'rejected')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_report_id on public.notifications(report_id);

-- 2. RLS POLICIES (InitPlan-optimized, strict owner-only)
alter table public.notifications enable row level security;
revoke all on public.notifications from anon;

drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications"
  on public.notifications for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Guard trigger so residents can only change is_read (not notification text/owner)
create or replace function public.guard_notification_update()
returns trigger
language plpgsql
set search_path = ''
as $$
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

drop trigger if exists guard_notification_update on public.notifications;
create trigger guard_notification_update
  before update on public.notifications
  for each row execute function public.guard_notification_update();

-- 3. AUTO-NOTIFY TRIGGER WHEN ADMIN UPDATES REPORT STATUS
create or replace function public.notify_resident_on_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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

revoke execute on function public.notify_resident_on_status_change() from public, anon, authenticated;

drop trigger if exists on_issue_status_notify on public.issue_reports;
create trigger on_issue_status_notify
  after update on public.issue_reports
  for each row execute function public.notify_resident_on_status_change();

-- 4. ENABLE SUPABASE REALTIME FOR LIVE TOASTS & BELL UPDATES
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
end $$;
