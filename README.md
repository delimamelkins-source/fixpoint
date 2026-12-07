# FixPoint — Barangay Matiao Streetlight & Road Issue Reporter

**Live App (Vercel):** https://fixpoint-red.vercel.app  
**Repository (GitHub):** https://github.com/delimamelkins-source/fixpoint

A full-stack civic issue reporting and tracking web application for **Barangay Matiao, City of Mati, Davao Oriental**, built with **React 19 + Vite + Tailwind CSS v4** and **Supabase (PostgreSQL, Auth, Row Level Security, Realtime, Private Storage)**.

## Key Features
- **Authentication & Role-Based Access (`resident` vs `admin`):** Enforced in both UI and PostgreSQL RLS + column-level guard triggers.
- **7-Table 3NF Relational Database:** `profiles`, `puroks`, `issue_categories`, `issue_reports`, `tags`, `report_tags` (M:N junction), and `notifications`.
- **SQL View & Triggers:**
  - `v_dashboard_kpis` (`security_invoker = true`) for real-time KPI summary cards
  - `on_auth_user_created` auto-creates resident profiles on signup
  - `on_issue_report_updated` auto-stamps `updated_at` and `resolved_at`
  - `on_issue_status_notify` auto-notifies residents via Supabase Realtime when Admins update status
  - `guard_report_fields`, `guard_profile_role`, `guard_notification_update` prevent unauthorized column tampering
- **Interactive Barangay Matiao Map:** Free open-source **Leaflet + OpenStreetMap** map for pinning issues (with 1-tap GPS) and viewing color-coded issue pins.
- **Dashboard Analytics & Export:** **Recharts** steady-readout bar charts, **Sonner** dark-mode toasts, 1-click Admin status controls, and CSV (injection-safe) / Print Summary export.
- **Responsive Dark UI:** Built for desktop (1280px+) and mobile (375px) with a floating `+ Report` button and docked bottom tab bar.

## Entity-Relationship Diagram (3NF)
```mermaid
erDiagram
    PROFILES ||--o{ ISSUE_REPORTS : submits
    PROFILES ||--o{ NOTIFICATIONS : receives
    PUROKS ||--o{ PROFILES : home_purok
    PUROKS ||--o{ ISSUE_REPORTS : located_in
    ISSUE_CATEGORIES ||--o{ ISSUE_REPORTS : categorizes
    ISSUE_REPORTS ||--o{ REPORT_TAGS : has
    TAGS ||--o{ REPORT_TAGS : labels
    ISSUE_REPORTS ||--o{ NOTIFICATIONS : triggers
```

## Quick Setup
1. Copy `.env.example` to `.env.local` and fill in your Supabase Project URL and Publishable Key (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
2. Run `supabase/schema.sql`, `supabase/seed.sql`, and `supabase/migration_notifications.sql` in the Supabase SQL Editor.
3. Install and run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Promote an admin account in Supabase **Table Editor → `profiles`** (change `role` from `resident` to `admin`).
