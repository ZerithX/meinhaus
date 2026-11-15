# System Design — Platform Furnitur Custom + AR

> Nama produk: **meinhaus** (sebelumnya RUMAKU di proposal lomba). Dokumen ini adalah acuan arsitektur untuk MVP/prototipe.

## 1. Requirements

### 1.1 Functional
| # | Kebutuhan | Aktor |
|---|---|---|
| F1 | Daftar/login (email, Google; Apple saat rilis iOS) | Konsumen, Pengrajin |
| F2 | Katalog furnitur: template produk + material yang tersedia | Konsumen |
| F3 | Preview 3D + **AR spatial preview** skala 1:1 di ruangan nyata | Konsumen |
| F4 | Kustomisasi dimensi (cm) & material, **estimasi harga real-time** | Konsumen |
| F5 | **AI design assistant**: teks bebas → parameter desain (produk, dimensi, material) | Konsumen |
| F6 | Buat pesanan custom → dikirim ke pengrajin pemilik template | Konsumen |
| F7 | Tracking status produksi transparan (timeline + foto progres) | Konsumen |
| F8 | Chat per pesanan (pengganti WhatsApp) | Keduanya |
| F9 | **Dashboard Mitra (Lite UI)**: terima spesifikasi, beri harga final, update status, kirim | Pengrajin |

### 1.2 Non-functional
| Aspek | Target MVP |
|---|---|
| Skala | < 1.000 user, < 50 pengrajin (prototipe/pilot) |
| Latensi | Katalog < 1 dtk; AI assist < 10 dtk; update status terlihat konsumen < 2 dtk (realtime) |
| Ketersediaan | Best effort (free/pro tier Supabase) |
| Biaya | ~Rp0 saat dev (free tier), AI dibatasi rate limit |
| Keamanan | RLS di semua tabel, harga dihitung server, secret tidak pernah di klien |
| Platform | Android + iOS (satu codebase), dashboard di browser |

### 1.3 Constraints
- 1 developer, perangkat **Windows + Android**; iPhone dipinjam dari teman untuk uji.
- Target waktu: secepatnya → pilih managed service, hindari server sendiri.
- Kode banyak dibuat dengan AI (vibe coding) → stack populer, konvensi eksplisit di `CLAUDE.md`.

### 1.4 Asumsi
- Setiap template produk dimiliki **satu pengrajin** (order otomatis diarahkan ke pemiliknya). Marketplace multi-bid ditunda.
- Pembayaran **di luar scope prototipe** (status `quoted → accepted` disimulasikan). Integrasi Midtrans/Xendit di fase berikut.
- Model 3D (`.glb` + `.usdz`) disiapkan manual dari Sketchfab/Poly Haven/Blender, bukan dihasilkan AI.

## 2. High-Level Design

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│ Mobile App Konsumen (Expo)  │        │ Dashboard Mitra (Vite+React) │
│  • Expo Router (screens)    │        │  • Lite UI: daftar order,    │
│  • TanStack Query (cache)   │        │    detail, ubah status, chat │
│  • 3D: WebView → viewer.html│        │  • public/viewer.html (AR)   │
│  • AR: buka viewer.html di  │        └──────────────┬───────────────┘
│    Chrome (WebXR) / Safari  │                       │
│    (Quick Look)             │                       │
└──────────────┬──────────────┘                       │
               │ HTTPS (JWT user)                     │
               ▼                                      ▼
┌──────────────────────────────────────────────────────────────────┐
│                           SUPABASE                               │
│  Auth (JWT) ─ Postgres + RLS ─ Storage ─ Realtime ─ Edge Funcs   │
│                                                                  │
│  RPC (SQL, security definer):     Edge Function (Deno):          │
│   • quote_price()                  • ai-design ──► Claude API    │
│   • place_order()                    (rate-limited, key di env)  │
│   • set_order_status()                                           │
│   • set_final_price()                                            │
└──────────────────────────────────────────────────────────────────┘
```

### 2.1 Data flow utama
1. **Browse & AR**: app → `select products, materials` (RLS: publik baca) → preview 3D di WebView yang memuat `viewer.html?src=<glb>&sx&sy&sz&color` (model-viewer, skala = dimensi custom / dimensi default) → tombol AR membuka URL yang sama di **browser asli**:
   - Android: Chrome → **WebXR** (skala & warna custom ikut).
   - iOS: Safari → model-viewer membuat USDZ dari scene → **AR Quick Look** (skala & warna ikut).
   - Alasan: AR (WebXR/Quick Look) tidak berjalan di dalam WebView, dan Scene Viewer bawaan Android tidak bisa menerima skala custom.
2. **Kustomisasi**: slider dimensi + pilih material → `rpc('quote_price')` → harga estimasi dari server (tidak dihitung di klien).
3. **AI assist**: teks user → `functions.invoke('ai-design')` → Edge Function verifikasi JWT, cek rate limit, kirim katalog + prompt ke Claude dengan *structured output* → kembalikan `{product_id, material_id, width_cm, ...}` → app mengisi form kustomisasi (user tetap bisa mengubah).
4. **Order**: `rpc('place_order')` → server hitung ulang harga, tentukan `artisan_id` dari produk, buat `orders` + `order_events(submitted)`.
5. **Produksi**: pengrajin di dashboard → `rpc('set_final_price')` / `rpc('set_order_status')` → insert `order_events` → **Realtime** mendorong ke app konsumen.
6. **Chat**: insert `messages` → Realtime ke kedua pihak.

### 2.2 Kenapa begini (trade-off ringkas)
| Keputusan | Alternatif | Alasan | Biaya trade-off |
|---|---|---|---|
| Expo + TS | Flutter | AI paling kuat di TS; build iOS di cloud (EAS) dari Windows | Performa grafis sedikit di bawah native |
| AR via `viewer.html` (model-viewer) dibuka di browser | ViroReact / ARCore native | Tanpa native code, jalan di Expo Go, kedua OS, satu kode viewer | Pindah app → browser saat AR; butuh HTTPS hosting; HP Android harus dukung ARCore |
| Supabase | Firebase / backend sendiri | Data relasional (order, material), RLS, Realtime, Storage dalam satu | Vendor lock-in ringan (tapi Postgres standar, mudah dipindah) |
| Logika bisnis di **SQL RPC** | Semua di Edge Function | Atomik, satu round-trip, tidak perlu service-role key | SQL lebih sulit di-debug untuk pemula |
| Dashboard **web** terpisah | Dashboard di app mobile | Lite UI lebih cepat dibuat, pengrajin tak perlu install | Dua codebase frontend |
| Tipe dibagi via `supabase gen types` | Monorepo workspace | Metro (Expo) + workspace sering bermasalah | Tipe di-generate ke 2 folder |

## 3. Deep Dive

### 3.1 Data model
```
auth.users 1─1 profiles (role: consumer | artisan | admin)
profiles   1─1 artisans (workshop_name, city, is_verified)
artisans   1─* products (template: dims default/min/max, model_glb_path, model_usdz_path, base_price, labor_factor)
products   *─* materials  via product_materials
orders     (consumer_id, artisan_id, product_id, material_id, width/height/depth_cm,
            notes, ai_brief jsonb, estimated_price, final_price, status)
orders     1─* order_events (status, note, photo_path, created_by)   ← timeline transparan
orders     1─* messages     (sender_id, body)
ai_requests (user_id, created_at)                                     ← rate limit AI
```

**State machine pesanan**
```
submitted ─(pengrajin beri harga)─► quoted ─(konsumen setuju)─► accepted
    │                                 │
    └──► rejected / cancelled ◄───────┘
accepted ► in_production ► finishing ► shipped ► completed
```
Transisi dijaga di `set_order_status()`; siapa boleh memindahkan ke status apa juga dicek di sana (konsumen hanya `accepted`/`cancelled`).

**Rumus estimasi harga (MVP, bisa diganti)**
```
luas_m2   = 2·(W·H + W·D + H·D) / 10000          (cm → m², pendekatan luas panel)
estimasi  = base_price + luas_m2 · material.price_per_m2 · product.labor_factor
```
Pengrajin bisa menimpa dengan `final_price` → status `quoted`.

### 3.2 API contract (dipanggil dari klien)
| Panggilan | Input | Output | Akses |
|---|---|---|---|
| `from('products').select(...)` | filter kategori | list produk | publik (aktif) |
| `rpc('quote_price')` | product_id, material_id, w, h, d | `numeric` | login |
| `rpc('place_order')` | product_id, material_id, w, h, d, notes, ai_brief | `uuid` order | consumer |
| `rpc('set_final_price')` | order_id, price, note | void | artisan pemilik |
| `rpc('set_order_status')` | order_id, status, note, photo_path | void | sesuai aturan transisi |
| `functions.invoke('ai-design')` | `{ prompt }` | `{ product_id, material_id, width_cm, height_cm, depth_cm, rationale }` | login, 10/jam |
| Realtime `order_events`, `messages` | filter `order_id` | stream insert | peserta order (RLS) |

### 3.3 Storage
| Bucket | Akses | Isi | Path |
|---|---|---|---|
| `models` | publik baca | `.glb`, `.usdz` | `{product_id}/model.glb` |
| `textures` | publik baca | gambar material | `{material_id}.jpg` |
| `order-photos` | privat (peserta order) | foto progres, foto ruangan | `{order_id}/{file}` |

### 3.4 Caching
- Klien: TanStack Query (`staleTime` 5 menit untuk katalog; order di-invalidate oleh event realtime).
- Aset 3D: CDN Supabase Storage; `model-viewer` cache di WebView. Batasi ukuran `.glb` < 5 MB (Draco/meshopt compression).

### 3.5 Error handling & retry
- TanStack Query: retry 2x untuk query, **tanpa** retry otomatis untuk mutasi (hindari order ganda). `place_order` menerima `client_request_id` unik → idempotent.
- Edge Function AI: timeout 30 dtk; jika gagal/ditolak, app jatuh ke kustomisasi manual (AI = pelengkap, bukan jalur kritis).
- AR tidak didukung perangkat → tetap tampil viewer 3D biasa.

## 4. Scale & Reliability
- **Estimasi beban pilot**: 1.000 user × 20 request/hari ≈ 20 rb req/hari ≈ 0,25 rps rata-rata. Free tier Supabase cukup.
- **Bottleneck pertama**: egress Storage (file 3D). Mitigasi: kompres `.glb`, thumbnail statis di katalog, baru unduh model di halaman detail.
- **Biaya AI**: rate limit 10 req/jam/user; model bisa diganti via env `AI_MODEL`.
- **Monitoring**: Sentry (crash app + dashboard), Supabase logs (Edge Function, Postgres), PostHog (funnel: lihat produk → AR → order).
- **Backup**: Supabase daily backup (paket Pro) + `supabase db dump` manual sebelum demo.

## 5. Security
1. **RLS aktif di semua tabel**; tidak ada `UPDATE/INSERT` langsung ke `orders` dari klien — hanya lewat RPC `security definer` yang memeriksa `auth.uid()`.
2. **Role tidak bisa dipilih sendiri** saat signup: trigger membuat profil `consumer`; promosi ke `artisan` oleh admin.
3. **Harga selalu dihitung server** (`quote_price` dipanggil ulang di `place_order`).
4. Secret (`ANTHROPIC_API_KEY`, service role) **hanya** di Supabase secrets. Klien hanya punya `anon key`.
5. Token sesi di `expo-secure-store` (Keychain/Keystore).
6. Validasi input: Zod di klien + `CHECK` constraint & validasi di RPC.
7. Foto ruangan/progres di bucket privat, URL bertanda tangan (signed URL) berumur pendek.
8. Prompt injection pada AI: output dibatasi ke JSON schema dan **ID yang divalidasi ulang** terhadap katalog di server — AI tidak bisa membuat order atau mengubah data.
9. Kepatuhan: kebijakan privasi (UU PDP), fitur hapus akun (syarat Play Store & App Store).

## 6. Struktur folder

```
Techno/
├── CLAUDE.md                     # aturan untuk AI/vibe coding (baca dulu!)
├── README.md                     # cara setup & menjalankan
├── docs/
│   └── SYSTEM_DESIGN.md          # dokumen ini
├── supabase/
│   ├── config.toml               # (dibuat oleh `supabase init`)
│   ├── migrations/
│   │   └── 20261115000000_init.sql   # skema, RLS, RPC, storage, realtime
│   ├── seed.sql                  # data contoh (material, produk)
│   └── functions/
│       ├── _shared/cors.ts
│       └── ai-design/index.ts    # AI assistant (Claude, structured output)
├── mobile/                       # App konsumen (Expo SDK 58)
│   ├── AGENTS.md                 # aturan Expo (dari template)
│   └── src/
│       ├── app/                  # ROUTES saja (Expo Router) — tipis, panggil features/
│       │   ├── _layout.tsx       # providers + auth gate
│       │   ├── (auth)/sign-in.tsx
│       │   ├── (tabs)/_layout.tsx
│       │   ├── (tabs)/index.tsx  # katalog
│       │   ├── (tabs)/orders.tsx # daftar pesanan
│       │   ├── (tabs)/profile.tsx
│       │   ├── product/[id].tsx  # detail + 3D/AR + kustomisasi + AI
│       │   └── order/[id].tsx    # timeline realtime + chat
│       ├── lib/                  # supabase client (SecureStore), query client, env
│       ├── features/             # per fitur: api.ts (data) + komponen
│       │   ├── auth/
│       │   ├── catalog/
│       │   ├── ar/               # ARViewer (WebView + model-viewer)
│       │   ├── customize/        # dimensi, material, harga
│       │   ├── ai/               # panggil ai-design
│       │   └── orders/           # order, timeline realtime, chat
│       ├── components/ui.tsx     # UI generik (Screen, Button, Field, ...)
│       └── types/domain.ts       # tipe domain (nanti: `supabase gen types`)
└── dashboard/                    # Dashboard Mitra (Vite + React)
    ├── public/viewer.html        # viewer 3D/AR bersama (dipakai app mobile)
    ├── vercel.json               # SPA rewrite untuk deploy
    └── src/
        ├── lib/supabase.ts
        ├── features/orders/api.ts  # list, detail, harga, status, foto, chat (realtime)
        ├── pages/                # LoginPage, OrdersPage, OrderDetailPage
        └── types/domain.ts
```

Aturan: `app/` dan `pages/` hanya merangkai; logika data ada di `features/*/api.ts`; komponen UI tidak memanggil Supabase langsung.

## 7. Yang perlu ditinjau ulang saat tumbuh
| Pemicu | Tindakan |
|---|---|
| Butuh pembayaran nyata | Edge Function `payments` + webhook Midtrans/Xendit; status `paid` |
| Banyak pengrajin per produk | Model *request for quote* / bidding, matching berdasarkan lokasi |
| AR perlu ganti material di dalam AR / ukur ruangan | Pindah ke AR native (ViroReact/expo module ARCore-ARKit) |
| Pengrajin minta mobile | Jadikan dashboard PWA dulu sebelum app native |
| Logika server makin kompleks | Pindahkan RPC ke service terpisah (NestJS) dengan tes |
| Trafik naik | Supabase Pro, CDN untuk model, read replica |
