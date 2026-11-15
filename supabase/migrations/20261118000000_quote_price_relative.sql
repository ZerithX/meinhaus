-- Rumus estimasi harga "opsi A" (keputusan 2026-11-15):
--   products.base_price = harga TOTAL untuk ukuran standar + material utama.
--   Material utama = material termahal yang tersedia untuk produk (sama dengan urutan di app).
--
--   harga = base_price × rasio_ukuran × faktor_material
--     rasio_ukuran    = luas_permukaan(ukuran pilihan) / luas_permukaan(ukuran standar)
--     faktor_material = 1 + PORSI_BAHAN × (harga_m2_material / harga_m2_material_utama − 1)
--     PORSI_BAHAN     = 0,5  → separuh harga dianggap bahan, separuh ongkos kerja
--   Dibulatkan ke ribuan. Ukuran standar + material utama ⇒ tepat base_price.
--
-- Catatan: kolom products.labor_factor tidak lagi dipakai rumus ini.

create or replace function public.quote_price(
  p_product_id uuid, p_material_id uuid,
  p_width_cm int, p_height_cm int, p_depth_cm int
) returns numeric language plpgsql stable security definer set search_path = public as $$
declare
  material_share constant numeric := 0.5;
  p public.products;
  m public.materials;
  ref_price numeric;
  area numeric;
  area_std numeric;
begin
  select * into p from public.products where id = p_product_id and is_active;
  if not found then raise exception 'product not found'; end if;

  select mat.* into m
  from public.materials mat
  join public.product_materials pm on pm.material_id = mat.id and pm.product_id = p.id
  where mat.id = p_material_id and mat.is_active;
  if not found then raise exception 'material not available for product'; end if;

  if p_width_cm  not between p.min_width_cm  and p.max_width_cm
  or p_height_cm not between p.min_height_cm and p.max_height_cm
  or p_depth_cm  not between p.min_depth_cm  and p.max_depth_cm then
    raise exception 'dimensions out of range';
  end if;

  select max(mat.price_per_m2) into ref_price
  from public.materials mat
  join public.product_materials pm on pm.material_id = mat.id and pm.product_id = p.id
  where mat.is_active;

  area     := 2.0 * (p_width_cm * p_height_cm + p_width_cm * p_depth_cm + p_height_cm * p_depth_cm);
  area_std := 2.0 * (p.default_width_cm * p.default_height_cm + p.default_width_cm * p.default_depth_cm
                     + p.default_height_cm * p.default_depth_cm);

  return round(
    p.base_price
    * (area / area_std)
    * (1 + material_share * (m.price_per_m2 / nullif(ref_price, 0) - 1)),
    -3);
end $$;
