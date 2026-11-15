-- =====================================================================
-- Init schema: furnitur custom + AR
-- Lihat docs/SYSTEM_DESIGN.md §3 & §5
-- =====================================================================

-- ---------- Enums ----------
create type public.user_role as enum ('consumer', 'artisan', 'admin');
create type public.order_status as enum (
  'submitted', 'quoted', 'accepted', 'in_production', 'finishing',
  'shipped', 'completed', 'rejected', 'cancelled'
);

-- ---------- Tables ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'consumer',
  full_name   text,
  phone       text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

create table public.artisans (
  id             uuid primary key references public.profiles (id) on delete cascade,
  workshop_name  text not null,
  city           text,
  bio            text,
  is_verified    boolean not null default false,
  created_at     timestamptz not null default now()
);

create table public.materials (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  category      text not null,                 -- kayu solid, plywood, rotan, ...
  price_per_m2  numeric(12,2) not null check (price_per_m2 >= 0),
  texture_path  text,                          -- storage: textures/
  color_hex     text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  artisan_id         uuid not null references public.artisans (id) on delete cascade,
  name               text not null,
  category           text not null,            -- meja, kursi, lemari, rak, ...
  description        text,
  base_price         numeric(12,2) not null check (base_price >= 0),
  labor_factor       numeric(5,2)  not null default 1.0 check (labor_factor > 0),
  default_width_cm   int not null check (default_width_cm  > 0),
  default_height_cm  int not null check (default_height_cm > 0),
  default_depth_cm   int not null check (default_depth_cm  > 0),
  min_width_cm  int not null, max_width_cm  int not null,
  min_height_cm int not null, max_height_cm int not null,
  min_depth_cm  int not null, max_depth_cm  int not null,
  model_glb_path     text,                     -- storage: models/{id}/model.glb
  model_usdz_path    text,                     -- storage: models/{id}/model.usdz (iOS AR)
  thumbnail_path     text,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  check (min_width_cm  <= default_width_cm  and default_width_cm  <= max_width_cm),
  check (min_height_cm <= default_height_cm and default_height_cm <= max_height_cm),
  check (min_depth_cm  <= default_depth_cm  and default_depth_cm  <= max_depth_cm)
);

create table public.product_materials (
  product_id   uuid references public.products (id) on delete cascade,
  material_id  uuid references public.materials (id) on delete cascade,
  primary key (product_id, material_id)
);

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  client_request_id  uuid not null,            -- idempotency key dari klien
  consumer_id        uuid not null references public.profiles (id),
  artisan_id         uuid not null references public.artisans (id),
  product_id         uuid not null references public.products (id),
  material_id        uuid not null references public.materials (id),
  width_cm  int not null check (width_cm  > 0),
  height_cm int not null check (height_cm > 0),
  depth_cm  int not null check (depth_cm  > 0),
  notes              text check (char_length(notes) <= 2000),
  ai_brief           jsonb,                    -- hasil AI assistant (jika dipakai)
  estimated_price    numeric(12,2) not null,
  final_price        numeric(12,2),
  status             public.order_status not null default 'submitted',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (consumer_id, client_request_id)
);
create index on public.orders (consumer_id, created_at desc);
create index on public.orders (artisan_id, status);

create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  status      public.order_status not null,
  note        text check (char_length(note) <= 1000),
  photo_path  text,                            -- storage: order-photos/{order_id}/...
  created_by  uuid not null references public.profiles (id),
  created_at  timestamptz not null default now()
);
create index on public.order_events (order_id, created_at);

create table public.messages (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  sender_id   uuid not null references public.profiles (id) default auth.uid(),
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index on public.messages (order_id, created_at);

create table public.ai_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index on public.ai_requests (user_id, created_at desc);

-- ---------- Helpers ----------
create or replace function public.my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_order_participant(p_order_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order_id and auth.uid() in (o.consumer_id, o.artisan_id)
  )
$$;

-- Profil otomatis saat signup. Role SELALU consumer (tidak dari metadata klien).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cegah user mengubah role-nya sendiri.
create or replace function public.prevent_role_change()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and coalesce(public.my_role()::text, '') <> 'admin'
     and auth.uid() is not null then
    raise exception 'role cannot be changed by user';
  end if;
  return new;
end $$;

create trigger profiles_role_guard
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- ---------- Business logic (RPC) ----------
create or replace function public.quote_price(
  p_product_id uuid, p_material_id uuid,
  p_width_cm int, p_height_cm int, p_depth_cm int
) returns numeric language plpgsql stable security definer set search_path = public as $$
declare
  p public.products;
  m public.materials;
  area_m2 numeric;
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

  area_m2 := 2.0 * (p_width_cm * p_height_cm + p_width_cm * p_depth_cm + p_height_cm * p_depth_cm) / 10000.0;
  return round(p.base_price + area_m2 * m.price_per_m2 * p.labor_factor, -3); -- bulat ke ribuan
end $$;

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

  v_price := public.quote_price(p_product_id, p_material_id, p_width_cm, p_height_cm, p_depth_cm);
  select artisan_id into v_artisan from public.products where id = p_product_id;

  insert into public.orders (client_request_id, consumer_id, artisan_id, product_id, material_id,
                             width_cm, height_cm, depth_cm, notes, ai_brief, estimated_price)
  values (p_client_request_id, v_uid, v_artisan, p_product_id, p_material_id,
          p_width_cm, p_height_cm, p_depth_cm, p_notes, p_ai_brief, v_price)
  returning id into v_order_id;

  insert into public.order_events (order_id, status, note, created_by)
  values (v_order_id, 'submitted', 'Pesanan dibuat', v_uid);

  return v_order_id;
end $$;

create or replace function public.set_final_price(p_order_id uuid, p_price numeric, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.artisan_id <> auth.uid() then raise exception 'forbidden'; end if;
  if o.status not in ('submitted', 'quoted') then raise exception 'cannot quote in status %', o.status; end if;
  if p_price is null or p_price <= 0 then raise exception 'invalid price'; end if;

  update public.orders set final_price = p_price, status = 'quoted', updated_at = now() where id = p_order_id;
  insert into public.order_events (order_id, status, note, created_by)
  values (p_order_id, 'quoted', coalesce(p_note, 'Harga final diberikan'), auth.uid());
end $$;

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
    allowed := (o.status = 'quoted' and p_status = 'accepted')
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

  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  insert into public.order_events (order_id, status, note, photo_path, created_by)
  values (p_order_id, p_status, p_note, p_photo_path, v_uid);
end $$;

-- ---------- RLS ----------
alter table public.profiles          enable row level security;
alter table public.artisans          enable row level security;
alter table public.materials         enable row level security;
alter table public.products          enable row level security;
alter table public.product_materials enable row level security;
alter table public.orders            enable row level security;
alter table public.order_events      enable row level security;
alter table public.messages          enable row level security;
alter table public.ai_requests       enable row level security;

-- profiles: lihat diri sendiri & lawan transaksi; ubah diri sendiri
create policy "profiles_select" on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (select 1 from public.orders o
               where (o.consumer_id = auth.uid() and o.artisan_id = profiles.id)
                  or (o.artisan_id = auth.uid() and o.consumer_id = profiles.id))
  );
create policy "profiles_update_self" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- katalog: publik baca
create policy "artisans_read"  on public.artisans for select using (true);
create policy "artisans_update_self" on public.artisans for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "materials_read" on public.materials for select using (is_active);
create policy "products_read"  on public.products  for select using (is_active or artisan_id = auth.uid());
create policy "products_artisan_write" on public.products for all to authenticated
  using (artisan_id = auth.uid()) with check (artisan_id = auth.uid());
create policy "pm_read" on public.product_materials for select using (true);

-- orders: hanya peserta, tanpa insert/update langsung (pakai RPC)
create policy "orders_select" on public.orders for select to authenticated
  using (auth.uid() in (consumer_id, artisan_id));

create policy "order_events_select" on public.order_events for select to authenticated
  using (public.is_order_participant(order_id));

create policy "messages_select" on public.messages for select to authenticated
  using (public.is_order_participant(order_id));
create policy "messages_insert" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_order_participant(order_id));

-- ai_requests: tidak ada policy → hanya service role (Edge Function) yang bisa akses.

-- RPC: hanya untuk user login
revoke execute on function public.quote_price, public.place_order,
  public.set_final_price, public.set_order_status from public, anon;
grant execute on function public.quote_price, public.place_order,
  public.set_final_price, public.set_order_status to authenticated;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values
  ('models', 'models', true),
  ('textures', 'textures', true),
  ('order-photos', 'order-photos', false)
on conflict (id) do nothing;

-- order-photos/{order_id}/...: hanya peserta order
create policy "order_photos_read" on storage.objects for select to authenticated
  using (bucket_id = 'order-photos'
         and public.is_order_participant(((storage.foldername(name))[1])::uuid));
create policy "order_photos_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'order-photos'
              and public.is_order_participant(((storage.foldername(name))[1])::uuid));

-- ---------- Realtime ----------
alter publication supabase_realtime add table public.orders, public.order_events, public.messages;
