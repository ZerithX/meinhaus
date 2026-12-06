-- Grant akses tabel untuk role API (anon, authenticated, service_role).
-- Supabase cloud baru tidak lagi otomatis memberi GRANT pada tabel yang dibuat role `postgres`
-- (config.toml: auto_expose_new_tables = false). Tanpa ini, PostgREST membalas
-- "permission denied for table ..." walau RLS + policy sudah benar → katalog kosong dan
-- Edge Function membalas "catalog unavailable".
-- RLS tetap menjadi penjaga satu-satunya; GRANT di sini hanya "boleh menyentuh tabel".

-- Wajib: tanpa USAGE pada schema, GRANT tabel tidak berlaku.
grant usage on schema public to anon, authenticated, service_role;

-- Katalog & direktori: publik baca (RLS membatasi baris: is_active, dsb.)
grant select on table public.artisans, public.materials, public.products,
                      public.product_materials to anon, authenticated;

-- Pengrajin mengelola produknya sendiri (policy products_artisan_write).
grant insert, update, delete on table public.products to authenticated;

-- Profil: baca sesuai policy, ubah hanya diri sendiri (RLS)
grant select, update on table public.profiles to authenticated;

-- Pesanan, event, chat: baca/tulis lewat policy peserta (RLS); mutasi status tetap lewat RPC.
grant select on table public.orders, public.order_events, public.messages to authenticated;
grant insert on table public.messages to authenticated;

-- Alamat: milik sendiri, semua operasi (RLS "addresses_own")
grant select, insert, update, delete on table public.addresses to authenticated;
-- Permintaan hapus akun: hanya baca milik sendiri; insert lewat RPC request_account_deletion (security definer).
grant select on table public.account_deletion_requests to authenticated;

-- Edge Function (desainin/ai-design) memakai service role untuk baca katalog & tulis ai_requests.
-- service_role menembus RLS by design, jadi butuh akses penuh semua tabel di schema public.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ai_requests: sengaja tidak untuk anon/authenticated; hanya service role (di atas).
