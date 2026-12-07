-- ============================================================
-- Migration: Barangay Matiao 17 Documented/Mapped Puroks + Resident Home Purok
-- Safe to run multiple times in Supabase SQL Editor
-- ============================================================

alter table public.profiles
  add column if not exists purok_id bigint references public.puroks(id) on delete set null,
  add column if not exists street_address text;

insert into public.puroks (name, zone_leader) values
  ('Purok Bagong Umaga', null),
  ('Purok Dalisay', null),
  ('Purok Dalisay 1', null),
  ('Purok Dalisay 2', null),
  ('Purok Interco', null),
  ('Purok Mabuhay 2', null),
  ('Purok Mabungahon', null),
  ('Purok Magsasaka', null),
  ('Purok Malinawon', null),
  ('Purok Maliwanag', null),
  ('Purok Mangagawa', null),
  ('Purok Matahimik', null),
  ('Purok Matulungin 2', null),
  ('Purok Pag-asa', null),
  ('Purok Pagkakaisa 1', null),
  ('Purok Pagkakaisa 2', null),
  ('Purok Pagkakaisa 3', null)
on conflict (name) do nothing;

-- Clean up any unused placeholder or unverified entries (safe: skips any referenced by reports)
delete from public.puroks
where name not in (
  'Purok Bagong Umaga',
  'Purok Dalisay',
  'Purok Dalisay 1',
  'Purok Dalisay 2',
  'Purok Interco',
  'Purok Mabuhay 2',
  'Purok Mabungahon',
  'Purok Magsasaka',
  'Purok Malinawon',
  'Purok Maliwanag',
  'Purok Mangagawa',
  'Purok Matahimik',
  'Purok Matulungin 2',
  'Purok Pag-asa',
  'Purok Pagkakaisa 1',
  'Purok Pagkakaisa 2',
  'Purok Pagkakaisa 3'
)
and not exists (
  select 1 from public.issue_reports r where r.purok_id = public.puroks.id
);
