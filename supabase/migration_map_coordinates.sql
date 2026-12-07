-- ============================================================
-- Migration: Add optional GPS / Map Pin coordinates to issue_reports
-- Run once in Supabase SQL Editor (100% 3NF, strict CHECK constraints)
-- ============================================================

alter table public.issue_reports
  add column if not exists latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  add column if not exists longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180));
