-- Profil: permintaan hapus akun (syarat Play Store/App Store & UU PDP).
-- Akun tidak dihapus langsung karena riwayat pesanan pengrajin merujuk ke profil pembeli;
-- permintaan dicatat lalu diproses admin (anonimisasi data pribadi) maksimal 30 hari.

create table public.account_deletion_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null unique references public.profiles (id) on delete cascade default auth.uid(),
  reason       text check (char_length(reason) <= 500),
  requested_at timestamptz not null default now(),
  processed_at timestamptz
);

alter table public.account_deletion_requests enable row level security;
-- Pengguna hanya bisa melihat permintaannya sendiri; insert lewat RPC.
create policy "deletion_select_own" on public.account_deletion_requests for select to authenticated
  using (user_id = auth.uid());

create or replace function public.request_account_deletion(p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if exists (
    select 1 from public.orders
    where (consumer_id = auth.uid() or artisan_id = auth.uid())
      and status not in ('completed', 'cancelled', 'rejected')
  ) then
    raise exception 'active orders';
  end if;
  insert into public.account_deletion_requests (user_id, reason)
  values (auth.uid(), nullif(trim(p_reason), ''))
  on conflict (user_id) do nothing;
  -- Data pribadi yang tidak dibutuhkan riwayat pesanan langsung dihapus.
  delete from public.addresses where user_id = auth.uid();
end $$;

revoke execute on function public.request_account_deletion(text) from public, anon;
grant execute on function public.request_account_deletion(text) to authenticated;
