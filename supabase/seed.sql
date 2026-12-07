-- Documented & mapped puroks of Barangay Matiao, City of Mati, Davao Oriental
-- Additional puroks and assigned Kagawads can be managed via the Admin Manage page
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

insert into public.issue_categories (name, description) values
  ('Streetlight', 'Busted, flickering, or leaning street lamps'),
  ('Drainage & Canal', 'Clogged canals, broken grates, or stagnant water'),
  ('Road & Pothole', 'Cracked asphalt, deep potholes, or uneven pavement'),
  ('Road Obstruction', 'Fallen branches, debris, or illegal dumping blocking roads'),
  ('Signage & Guardrail', 'Damaged street signs, mirrors, or pedestrian railings')
on conflict (name) do nothing;

insert into public.tags (name) values
  ('No Light'),
  ('Flooding'),
  ('Safety Hazard'),
  ('Near School'),
  ('Blocking Traffic'),
  ('Exposed Wire')
on conflict (name) do nothing;
