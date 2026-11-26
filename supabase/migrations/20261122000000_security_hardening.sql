-- Hardening keamanan & edge case (audit OWASP Top 10, 2026-11-22).
-- A01 Broken Access Control · A04 Insecure Design · A05 Misconfiguration · A08 Integrity.
-- Constraint baru memakai NOT VALID: data lama tidak diperiksa ulang, baris baru/ubahan wajib patuh.

-- ---------------------------------------------------------------------
-- 1. Pengrajin tidak boleh memberi dirinya lencana "terverifikasi" (A01)
-- ---------------------------------------------------------------------
create or replace function public.guard_artisan_verification()
returns trigger language plpgsql as $$
begin
  if new.is_verified is distinct from old.is_verified
     and auth.uid() is not null and coalesce(public.my_role()::text, '') <> 'admin' then
    raise exception 'verification can only be changed by admin';
  end if;
  return new;
end $$;

create trigger artisans_verification_guard
  before update on public.artisans
  for each row execute function public.guard_artisan_verification();

-- ---------------------------------------------------------------------
-- 2. Batas panjang/format data profil & pesanan (A03/A05, cegah payload raksasa)
-- ---------------------------------------------------------------------
alter table public.profiles
  add constraint profiles_full_name_len check (full_name is null or char_length(full_name) <= 80) not valid,
  add constraint profiles_phone_fmt    check (phone is null or phone ~ '^[0-9+ -]{8,20}$') not valid,
  -- avatar hanya dari Storage Supabase (cegah pelacak/IP-grabber dari domain lain)
  add constraint profiles_avatar_src   check (avatar_url is null or avatar_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/') not valid;

alter table public.artisans
  add constraint artisans_workshop_len check (char_length(workshop_name) between 2 and 80) not valid,
  add constraint artisans_bio_len      check (bio is null or char_length(bio) <= 1000) not valid;

alter table public.orders
  add constraint orders_ai_brief_size check (ai_brief is null or octet_length(ai_brief::text) <= 16000) not valid;

-- ---------------------------------------------------------------------
-- 3. place_order: batas laju, tidak boleh memesan produk sendiri
-- ---------------------------------------------------------------------
create or replace function public.place_order(
  p_client_request_id uuid,
  p_product_id uuid, p_material_id uuid,
  p_width_cm int, p_height_cm int, p_depth_cm int,
  p_notes text default null, p_ai_brief jsonb default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_order_id uuid;
  v_artisan uuid;
  v_price numeric;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;

  -- idempotent: request yang sama mengembalikan order yang sama
  select id into v_order_id from public.orders
  where consumer_id = v_uid and client_request_id = p_client_request_id;
  if found then return v_order_id; end if;

  -- cegah spam pesanan ke pengrajin
  if (select count(*) from public.orders
      where consumer_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many orders';
  end if;

  v_price := public.quote_price(p_product_id, p_material_id, p_width_cm, p_height_cm, p_depth_cm);
  select artisan_id into v_artisan from public.products where id = p_product_id;
  if v_artisan = v_uid then raise exception 'cannot order own product'; end if;

  insert into public.orders (client_request_id, consumer_id, artisan_id, product_id, material_id,
                             width_cm, height_cm, depth_cm, notes, ai_brief, estimated_price)
  values (p_client_request_id, v_uid, v_artisan, p_product_id, p_material_id,
          p_width_cm, p_height_cm, p_depth_cm, nullif(trim(p_notes), ''), p_ai_brief, v_price)
  returning id into v_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (v_order_id, 'submitted', 'Pesanan dibuat', v_uid);

  return v_order_id;
end $$;

-- ---------------------------------------------------------------------
-- 4. set_final_price: tanggal WIB (bukan UTC), batas harga wajar
-- ---------------------------------------------------------------------
create or replace function public.set_final_price(
  p_order_id uuid, p_price numeric, p_note text default null, p_due_date date default null
) returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.artisan_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status not in ('submitted', 'quoted') then raise exception 'cannot quote in status %', o.status; end if;
  if p_price is null or p_price <= 0 or p_price > 999999999 then raise exception 'invalid price'; end if;
  if p_due_date is not null and p_due_date <= (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'due date must be in the future';
  end if;
  if p_due_date is not null and p_due_date > (now() at time zone 'Asia/Jakarta')::date + 365 then
    raise exception 'due date too far';
  end if;

  update public.orders set
    final_price = p_price,
    due_date = p_due_date,
    quote_note = left(nullif(trim(p_note), ''), 1000),
    quote_expires_at = now() + interval '2 days',
    rejection_reason = null,
    rejection_note = null,
    status = 'quoted',
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'quoted', coalesce(left(nullif(trim(p_note), ''), 1000), 'Harga & tenggat diajukan'), auth.uid());
end $$;

-- ---------------------------------------------------------------------
-- 5. accept_quote: pembeli menyetujui HARGA & TENGGAT YANG DIA LIHAT (A04)
--    Mencegah race: pengrajin mengubah usulan saat pembeli sedang menekan "Setuju".
--    Usulan kedaluwarsa (quote_expires_at) tidak bisa disetujui.
-- ---------------------------------------------------------------------
create or replace function public.accept_quote(
  p_order_id uuid, p_expected_price numeric, p_expected_due date default null
) returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.consumer_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status <> 'quoted' then raise exception 'no active quote'; end if;
  if o.quote_expires_at is not null and o.quote_expires_at < now() then raise exception 'quote expired'; end if;
  if o.final_price is distinct from p_expected_price or o.due_date is distinct from p_expected_due then
    raise exception 'quote changed';
  end if;

  update public.orders set status = 'accepted', updated_at = now() where id = p_order_id;
  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'accepted', 'Pembeli menyetujui harga & tenggat', auth.uid());
end $$;

-- ---------------------------------------------------------------------
-- 6. set_order_status: usulan kedaluwarsa, foto harus milik pesanan ini, catatan dibatasi
-- ---------------------------------------------------------------------
create or replace function public.set_order_status(
  p_order_id uuid, p_status public.order_status,
  p_note text default null, p_photo_path text default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  v_uid uuid := auth.uid();
  allowed boolean := false;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;

  if v_uid = o.consumer_id then
    allowed := (o.status = 'quoted' and p_status = 'accepted'
                and (o.quote_expires_at is null or o.quote_expires_at >= now()))
            or (o.status in ('submitted', 'quoted') and p_status = 'cancelled')
            or (o.status = 'shipped' and p_status = 'completed');
  elsif v_uid = o.artisan_id then
    allowed := (o.status = 'submitted'     and p_status = 'rejected')
            or (o.status = 'accepted'      and p_status = 'in_production')
            or (o.status = 'in_production' and p_status = 'finishing')
            or (o.status = 'finishing'     and p_status = 'shipped');
  end if;

  if not allowed then
    raise exception 'transition % -> % not allowed', o.status, p_status;
  end if;

  -- foto progres wajib berada di folder pesanan ini: order-photos/{order_id}/...
  if p_photo_path is not null and p_photo_path not like p_order_id::text || '/%' then
    raise exception 'invalid photo path';
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  insert into public.order_events (order_id, status, note, photo_path, created_by)
  values (p_order_id, p_status, left(nullif(trim(p_note), ''), 1000), p_photo_path, v_uid);
end $$;

-- ---------------------------------------------------------------------
-- 7. Batas laju chat (cegah spam/flood)
-- ---------------------------------------------------------------------
create or replace function public.throttle_messages()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too many messages';
  end if;
  return new;
end $$;

create trigger messages_throttle
  before insert on public.messages
  for each row execute function public.throttle_messages();

-- ---------------------------------------------------------------------
-- 8. Storage: batas ukuran & tipe file (A05)
-- ---------------------------------------------------------------------
update storage.buckets set file_size_limit = 5242880,                       -- 5 MB
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'order-photos';
update storage.buckets set file_size_limit = 31457280,                      -- 30 MB
       allowed_mime_types = array['model/gltf-binary', 'model/vnd.usdz+zip', 'application/octet-stream']
 where id = 'models';
update storage.buckets set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'textures';

-- ---------------------------------------------------------------------
-- 9. Hak eksekusi fungsi (prinsip least privilege)
-- ---------------------------------------------------------------------
revoke execute on function public.my_role(), public.is_order_participant(uuid),
  public.shipping_fee_for(int, int, int), public.accept_quote(uuid, numeric, date),
  public.guard_artisan_verification(), public.throttle_messages()
  from public, anon;
grant execute on function public.my_role(), public.is_order_participant(uuid),
  public.accept_quote(uuid, numeric, date) to authenticated;

-- Fungsi baru di masa depan tidak otomatis bisa dipanggil tamu (anon); grant eksplisit per fungsi.
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;
