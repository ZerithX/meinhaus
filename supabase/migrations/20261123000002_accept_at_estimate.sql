-- "Terima Pesanan" (Figma C1 642:4999): pengrajin menerima pesanan pada harga sistem
-- (estimated_price) tanpa mengubah harga. set_order_status() sengaja tidak punya transisi
-- submitted -> accepted karena status itu biasanya lahir dari persetujuan harga pembeli.
-- RPC ini menutup celah tersebut dengan mendokumentasikan harga & tenggat yang disepakati.

create or replace function public.accept_order_at_estimate(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  v_lead int;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if o.artisan_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status <> 'submitted' then raise exception 'cannot accept in status %', o.status; end if;

  -- Tenggat = tanggal pesanan + lead time produk (default 21 hari, sama seperti set_final_price awal).
  select coalesce(lead_time_days, 21) into v_lead from public.products where id = o.product_id;

  update public.orders set
    final_price = o.estimated_price,
    due_date = (o.created_at at time zone 'Asia/Jakarta')::date + coalesce(v_lead, 21),
    quote_note = null,
    quote_expires_at = null,
    rejection_reason = null,
    rejection_note = null,
    status = 'accepted',
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'accepted', 'Pesanan diterima pengrajin pada harga sistem', auth.uid());
end $$;

revoke execute on function public.accept_order_at_estimate(uuid) from public, anon;
grant execute on function public.accept_order_at_estimate(uuid) to authenticated;
