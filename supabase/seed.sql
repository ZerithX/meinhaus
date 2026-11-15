-- Data contoh untuk development LOKAL (`supabase db reset`).
-- JANGAN jalankan di production: membuat user demo dengan password tetap.

-- User demo: pengrajin & konsumen (password: password123)
insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                        created_at, updated_at, confirmation_token, recovery_token,
                        email_change, email_change_token_new)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
   'authenticated', 'authenticated', 'pengrajin@demo.test',
   extensions.crypt('password123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Pak Darto"}',
   now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
   'authenticated', 'authenticated', 'konsumen@demo.test',
   extensions.crypt('password123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Rina"}',
   now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), id, id::text,
       jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');

-- profil dibuat oleh trigger; jadikan user pertama pengrajin
update public.profiles set role = 'artisan' where id = '11111111-1111-1111-1111-111111111111';
insert into public.artisans (id, workshop_name, city, bio, is_verified)
values ('11111111-1111-1111-1111-111111111111', 'Mebel Darto Jepara', 'Jepara',
        'Pengrajin kayu jati sejak 1998.', true);

-- Material
insert into public.materials (id, name, category, price_per_m2, color_hex) values
  ('aaaaaaa1-0000-0000-0000-000000000001', 'Jati Solid',      'kayu solid', 1200000, '#8B5A2B'),
  ('aaaaaaa1-0000-0000-0000-000000000002', 'Mahoni',          'kayu solid',  850000, '#6B3A2A'),
  ('aaaaaaa1-0000-0000-0000-000000000003', 'Plywood HPL Oak', 'panel',       450000, '#C8A97E'),
  ('aaaaaaa1-0000-0000-0000-000000000004', 'Plywood HPL Putih','panel',      400000, '#F2F2F2'),
  ('aaaaaaa1-0000-0000-0000-000000000005', 'Rotan Sintetis',  'anyaman',     650000, '#B08850');

-- Produk (model_glb_path diisi setelah upload ke bucket `models`)
insert into public.products (id, artisan_id, name, category, description, base_price, labor_factor,
  default_width_cm, default_height_cm, default_depth_cm,
  min_width_cm, max_width_cm, min_height_cm, max_height_cm, min_depth_cm, max_depth_cm,
  model_glb_path, model_usdz_path)
values
  ('bbbbbbb1-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'Meja Kerja Minimalis', 'meja', 'Meja kerja dengan kaki ramping, cocok untuk kamar kecil.',
   500000, 1.0, 120, 75, 60, 80, 180, 70, 80, 45, 80,
   'bbbbbbb1-0000-0000-0000-000000000001/model.glb', 'bbbbbbb1-0000-0000-0000-000000000001/model.usdz'),
  ('bbbbbbb1-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'Rak Buku Terbuka', 'rak', 'Rak 4 susun tanpa pintu.',
   400000, 1.2, 80, 160, 30, 50, 120, 100, 200, 25, 40,
   'bbbbbbb1-0000-0000-0000-000000000002/model.glb', 'bbbbbbb1-0000-0000-0000-000000000002/model.usdz'),
  ('bbbbbbb1-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'Lemari Pakaian 2 Pintu', 'lemari', 'Lemari 2 pintu dengan gantungan dan laci.',
   1500000, 1.4, 100, 190, 55, 80, 160, 170, 220, 50, 65,
   'bbbbbbb1-0000-0000-0000-000000000003/model.glb', 'bbbbbbb1-0000-0000-0000-000000000003/model.usdz'),
  -- Produk dari desain Figma (Beranda → Rekomendasi). Foto demo ada di mobile/assets/beranda/images.
  ('bbbbbbb1-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111',
   'Kursi Makan Aruna', 'kursi', 'Kursi makan kayu jati dengan sandaran melengkung.',
   850000, 1.0, 45, 85, 50, 40, 55, 75, 100, 40, 60,
   'bbbbbbb1-0000-0000-0000-000000000004/model.glb', 'bbbbbbb1-0000-0000-0000-000000000004/model.usdz'),
  ('bbbbbbb1-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111',
   'Meja Samping Nara', 'meja', 'Meja samping ringkas dengan laci.',
   650000, 1.0, 45, 55, 40, 35, 70, 45, 70, 30, 55,
   'bbbbbbb1-0000-0000-0000-000000000005/model.glb', 'bbbbbbb1-0000-0000-0000-000000000005/model.usdz');

insert into public.product_materials (product_id, material_id)
select p.id, m.id from public.products p cross join public.materials m
where not (p.category = 'lemari' and m.category = 'anyaman');

-- ---------- Detail produk & KENALIN (migration 20261116000000_product_details) ----------
update public.materials set is_solid = true,
  description = 'Kuat dan tahan rayap, serat cokelat keemasan. Bukan kayu olahan.',
  tags = '{"Finishing natural"}' where id = 'aaaaaaa1-0000-0000-0000-000000000001';
update public.materials set is_solid = true,
  description = 'Serat halus kemerahan, stabil dan mudah dibentuk. Lebih terjangkau dari jati.',
  tags = '{"Finishing natural"}' where id = 'aaaaaaa1-0000-0000-0000-000000000002';
update public.materials set is_solid = false,
  description = 'Panel kayu lapis berlapis HPL motif oak. Rapi, tahan gores, ringan.',
  tags = '{"Lapisan HPL"}' where id = 'aaaaaaa1-0000-0000-0000-000000000003';
update public.materials set is_solid = false,
  description = 'Panel kayu lapis berlapis HPL putih. Bersih dan mudah dirawat.',
  tags = '{"Lapisan HPL"}' where id = 'aaaaaaa1-0000-0000-0000-000000000004';
update public.materials set is_solid = false,
  description = 'Anyaman rotan sintetis, tahan cuaca dan ringan.',
  tags = '{"Anyaman tangan"}' where id = 'aaaaaaa1-0000-0000-0000-000000000005';

update public.products set wood_legality = 'deklarasi_mandiri';
update public.products set highlights = '{"2 laci"}' where id = 'bbbbbbb1-0000-0000-0000-000000000005';
update public.products set highlights = '{"4 susun"}' where id = 'bbbbbbb1-0000-0000-0000-000000000002';
update public.products set highlights = '{"2 pintu"}' where id = 'bbbbbbb1-0000-0000-0000-000000000003';

-- Produk tambahan untuk katalog (Figma: Jelajahi · Katalog (Meja))
insert into public.products (id, artisan_id, name, category, description, base_price, labor_factor,
  default_width_cm, default_height_cm, default_depth_cm,
  min_width_cm, max_width_cm, min_height_cm, max_height_cm, min_depth_cm, max_depth_cm, wood_legality, highlights)
values
  ('bbbbbbb1-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111',
   'Meja Rak Sela', 'meja', 'Meja dengan rak terbuka di bawah.',
   1150000, 1.1, 80, 110, 35, 60, 120, 90, 130, 30, 45, 'deklarasi_mandiri', '{"3 rak"}'),
  ('bbbbbbb1-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111',
   'Meja Makan Aruna', 'meja', 'Meja makan untuk 4–6 orang.',
   3200000, 1.0, 160, 75, 90, 120, 200, 72, 78, 80, 100, 'deklarasi_mandiri', '{"4–6 orang"}');

insert into public.product_materials (product_id, material_id)
select p.id, m.id from public.products p cross join public.materials m
where p.id in ('bbbbbbb1-0000-0000-0000-000000000006', 'bbbbbbb1-0000-0000-0000-000000000007')
  and m.category <> 'anyaman';
