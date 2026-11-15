-- B5 · Pembayaran DP & Pelacakan (Figma 642:4779).
-- Alamat pengiriman, ongkir, pembayaran DP (SIMULASI — belum ada payment gateway), syarat DP sebelum produksi.

-- ---------- Alamat ----------
create table public.addresses (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  recipient_name text not null check (char_length(recipient_name) between 2 and 80),
  phone          text not null check (phone ~ '^[0-9+ -]{8,20}$'),
  street         text not null check (char_length(street) between 5 and 200),
  district       text check (char_length(district) <= 80),          -- kecamatan
  city           text not null check (char_length(city) between 2 and 80),
  province       text check (char_length(province) <= 80),
  postal_code    text check (postal_code ~ '^[0-9]{5}$'),
  is_default     boolean not null default true,
  created_at     timestamptz not null default now()
);
create index on public.addresses (user_id);

alter table public.addresses enable row level security;
create policy "addresses_own" on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Kolom pesanan ----------
alter table public.orders
  add column shipping_fee numeric(12,2),
  add column shipping_address jsonb,          -- salinan alamat saat DP (alamat bisa berubah kemudian)
  add column payment_method text check (payment_method in ('qris', 'va', 'ewallet')),
  add column dp_amount numeric(12,2),
  add column dp_paid_at timestamptz;

-- Ongkir sederhana dari volume (m³): Rp25.000 + Rp200.000/m³, dibulatkan ribuan.
create or replace function public.shipping_fee_for(p_width_cm int, p_height_cm int, p_depth_cm int)
returns numeric language sql immutable as $$
  select round(25000 + (p_width_cm::numeric * p_height_cm * p_depth_cm / 1000000.0) * 200000, -3)
$$;

-- Rincian biaya untuk layar Konfirmasi (pembeli pemilik pesanan saja).
create or replace function public.order_costs(p_order_id uuid)
returns table (furniture numeric, shipping numeric, total numeric, dp numeric, remaining numeric)
language plpgsql stable security definer set search_path = public as $$
declare o public.orders; f numeric; s numeric; d numeric;
begin
  select * into o from public.orders where id = p_order_id;
  if not found or auth.uid() not in (o.consumer_id, o.artisan_id) then raise exception 'forbidden'; end if;
  f := coalesce(o.final_price, o.estimated_price);
  s := coalesce(o.shipping_fee, public.shipping_fee_for(o.width_cm, o.height_cm, o.depth_cm));
  d := coalesce(o.dp_amount, round(f * o.dp_percent / 100.0, -3));
  return query select f, s, f + s, d, f + s - d;
end $$;

-- Bayar DP (SIMULASI): kunci alamat, ongkir, metode, jumlah DP.
create or replace function public.pay_dp(p_order_id uuid, p_address_id uuid, p_method text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; a public.addresses; dp numeric; label text;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.consumer_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status <> 'accepted' then raise exception 'order not accepted'; end if;
  if o.dp_paid_at is not null then raise exception 'dp already paid'; end if;
  if p_method not in ('qris', 'va', 'ewallet') then raise exception 'invalid method'; end if;

  select * into a from public.addresses where id = p_address_id and user_id = auth.uid();
  if not found then raise exception 'address not found'; end if;

  dp := round(o.final_price * o.dp_percent / 100.0, -3);
  label := case p_method when 'qris' then 'QRIS' when 'va' then 'Virtual Account' else 'E-wallet' end;

  update public.orders set
    shipping_fee = public.shipping_fee_for(o.width_cm, o.height_cm, o.depth_cm),
    shipping_address = jsonb_build_object(
      'recipient_name', a.recipient_name, 'phone', a.phone, 'street', a.street,
      'district', a.district, 'city', a.city, 'province', a.province, 'postal_code', a.postal_code),
    payment_method = p_method,
    dp_amount = dp,
    dp_paid_at = now(),
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'accepted', 'DP Rp' || to_char(dp, 'FM999G999G999') || ' dibayar via ' || label || ' · Persiapan bahan', auth.uid());
end $$;

-- Produksi hanya boleh dimulai setelah DP dibayar.
create or replace function public.require_dp_before_production()
returns trigger language plpgsql as $$
begin
  if new.status = 'in_production' and old.status = 'accepted' and new.dp_paid_at is null then
    raise exception 'DP belum dibayar pembeli';
  end if;
  return new;
end $$;

create trigger orders_require_dp
  before update of status on public.orders
  for each row execute function public.require_dp_before_production();

revoke execute on function public.order_costs(uuid), public.pay_dp(uuid, uuid, text) from public, anon;
grant execute on function public.order_costs(uuid), public.pay_dp(uuid, uuid, text) to authenticated;
