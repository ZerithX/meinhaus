-- Detail produk (Figma: Detail Produk 642:1820): label legalitas kayu & info material untuk kartu KENALIN.

-- Legalitas kayu per produk (diunggah mitra; flow: "legalitas kayu dapat dilihat pembeli di halaman produk").
create type public.wood_legality as enum ('svlk', 'deklarasi_mandiri');

alter table public.products
  add column wood_legality public.wood_legality,
  add column highlights text[] not null default '{}';   -- mis. {"2 laci"} → ditampilkan di subjudul

-- Info material untuk edukasi pembeli (KENALIN).
alter table public.materials
  add column description text check (char_length(description) <= 300),
  add column is_solid boolean,                            -- true = kayu solid, false = olahan/panel
  add column tags text[] not null default '{}';           -- mis. {"Finishing natural"}

-- Kolom baru ikut kebijakan RLS yang sudah ada (select publik untuk produk/material aktif).
