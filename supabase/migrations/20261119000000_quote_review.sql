-- B4 · Persetujuan Harga & Tenggat (Figma 642:4344).
-- Pengrajin mengajukan harga + tenggat + alasan; pembeli menyetujui atau menolak (dengan alasan).

-- Lama pengerjaan standar per produk → "perkiraan selesai" awal (sebelum usulan pengrajin).
alter table public.products add column lead_time_days int not null default 21 check (lead_time_days between 1 and 365);

alter table public.orders
  add column due_date date,                                      -- tenggat usulan pengrajin
  add column quote_note text check (char_length(quote_note) <= 1000), -- alasan perubahan dari pengrajin
  add column quote_expires_at timestamptz,                       -- batas waktu pembeli menanggapi
  add column dp_percent smallint not null default 50 check (dp_percent between 0 and 100),
  add column rejection_reason text check (rejection_reason in ('harga', 'tenggat', 'spesifikasi', 'lainnya')),
  add column rejection_note text check (char_length(rejection_note) <= 500);

-- set_final_price lama (3 argumen) diganti versi dengan tenggat.
drop function if exists public.set_final_price(uuid, numeric, text);

create or replace function public.set_final_price(
  p_order_id uuid, p_price numeric, p_note text default null, p_due_date date default null
) returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.artisan_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status not in ('submitted', 'quoted') then raise exception 'cannot quote in status %', o.status; end if;
  if p_price is null or p_price <= 0 then raise exception 'invalid price'; end if;
  if p_due_date is not null and p_due_date <= current_date then raise exception 'due date must be in the future'; end if;

  update public.orders set
    final_price = p_price,
    due_date = p_due_date,
    quote_note = nullif(trim(p_note), ''),
    quote_expires_at = now() + interval '2 days',
    rejection_reason = null,
    rejection_note = null,
    status = 'quoted',
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'quoted', coalesce(nullif(trim(p_note), ''), 'Harga & tenggat diajukan'), auth.uid());
end $$;

-- Pembeli menolak usulan → pesanan kembali ke pengrajin (status submitted) untuk diajukan ulang.
create or replace function public.reject_quote(p_order_id uuid, p_reason text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  label text;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.consumer_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status <> 'quoted' then raise exception 'no active quote'; end if;
  if p_reason not in ('harga', 'tenggat', 'spesifikasi', 'lainnya') then raise exception 'invalid reason'; end if;
  if p_reason = 'lainnya' and coalesce(trim(p_note), '') = '' then raise exception 'note required for lainnya'; end if;

  label := case p_reason
    when 'harga' then 'Harga terlalu tinggi'
    when 'tenggat' then 'Tenggat terlalu lama'
    when 'spesifikasi' then 'Ingin ubah spesifikasi'
    else 'Lainnya' end;

  update public.orders set
    status = 'submitted',
    rejection_reason = p_reason,
    rejection_note = nullif(trim(p_note), ''),
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'submitted',
          'Usulan ditolak: ' || label || coalesce(' — ' || nullif(trim(p_note), ''), ''), auth.uid());
end $$;

revoke execute on function public.set_final_price(uuid, numeric, text, date), public.reject_quote(uuid, text, text) from public, anon;
grant execute on function public.set_final_price(uuid, numeric, text, date), public.reject_quote(uuid, text, text) to authenticated;
