# Progres Implementasi — meinhaus

> **Baca ini dulu di setiap chat baru.** Dokumen ini adalah "memori" proyek: apa yang sudah dibuat,
> di mana kodenya, keputusan penting, dan apa langkah berikutnya.
> **Setiap selesai mengerjakan sesuatu, tambahkan entri di [Changelog](#4-changelog) dan perbarui tabel status.**

- Proposal & flow: `flow_propo.txt` (nama lama: RUMAKU → sekarang **meinhaus**)
- Arsitektur: [`docs/SYSTEM_DESIGN.md`](SYSTEM_DESIGN.md) · Aturan kode: [`CLAUDE.md`](../CLAUDE.md) · Setup: [`README.md`](../README.md)
- Figma: `https://www.figma.com/design/Hos7Ri4Hp7ZBVyUeCjUy0p/` → halaman **[04] Prototype** (node `21:342`)

---

## 1. Status layar (Figma → kode)

Legenda: ✅ sesuai desain hi-fi · 🟡 fungsional tapi belum sesuai desain · ⬜ belum dibuat

### Pembeli (app mobile `mobile/`)
| Layar | Figma node | Status | File kode |
|---|---|---|---|
| Splash (01 Memuat → 04 Logo Naik) | section `219:2` (`219:3`, `220:24`, `352:308`, `348:264`) | ✅ beranimasi | `src/features/onboarding/AnimatedSplash.tsx` |
| Get Started | `642:581` | ✅ (hero = poster video) | `src/app/welcome.tsx` |
| Login / Sign Up / Lupa sandi (+ Memproses, Error, Pilih peran Mitra, Toast akun dibuat, Cek emailmu) | section `642:648` | ✅ (Google belum aktif; halaman set sandi baru belum ada) | `src/app/(auth)/sign-in.tsx`, `sign-up.tsx`, `forgot-password.tsx`, `src/features/auth/components.tsx`, `src/components/Toast.tsx` |
| Beranda · State · Tamu | `642:1391` | ✅ | `src/app/(tabs)/index.tsx`, `src/features/home/*` |
| Beranda · Sheet · Pilih furnitur AR | `642:1555` | ✅ (pilihan → layar atur ukuran + AR) | `src/features/ar/ChooseFurnitureSheet.tsx` |
| Jelajahi · Katalog | `642:1739` | ✅ chip filter, cari, grid 2 kolom | `src/app/(tabs)/jelajahi.tsx`, `src/features/catalog/ProductCard.tsx` |
| Detail Produk | `642:1820` | ✅ galeri (1 foto), harga estimasi, legalitas, ukuran standar, KENALIN | `src/app/product/[id].tsx` |
| Atur ukuran & material (+AR, AI) → Ringkasan | — (pengganti sementara AR hi-fi) | 🟡 | `src/app/customize/[id].tsx` |
| AR (pindai, cek muat, material, tanpa AR) | section `642:1891` | 🟡 AR via `viewer.html` di browser, dari layar Atur ukuran | `src/features/ar/ARViewer.tsx`, `dashboard/public/viewer.html` |
| Desainin (foto + AI) | — | ✅ unggah/ambil foto ruangan, pilih ruangan & ukuran ruang, terhubung ke Edge Function `desainin` (Gemini AI + fallback aturan), lanjut ke AR/Checkout | `src/app/(tabs)/desainin.tsx`, `src/features/desainin/api.ts` |
| Ringkasan Pesanan · Login konteks pesanan · Spesifikasi terkirim (+ toast akun dibuat) | section `642:2481` | ✅ dibangun dari **metadata** Figma (kuota MCP habis) — label tombol bawah & warna kartu perlu dicek ulang | `src/app/checkout.tsx`, `src/app/order/sent.tsx`, `src/features/orders/draft.ts` |
| Tinjau Usulan Harga & Tenggat (+ banner Beranda, sheet Setujui, sheet Tolak + state Lainnya tanpa catatan) | section `642:4344` | ✅ dibangun dari **metadata** Figma — salin teks diusulkan, perlu dicek ulang | `src/app/quote/[id].tsx`, `src/features/orders/QuoteSheets.tsx`, `quote.ts`, `src/features/home/OrderHighlights.tsx` |
| Konfirmasi Pesanan & Alamat · Pembayaran DP · Pesanan Berhasil · Pelacakan Progres | section `642:4779` | ✅ pembayaran **simulasi**; dibangun dari **metadata** Figma | `src/app/payment/[id]/{index,dp,success}.tsx`, `src/app/address.tsx`, `src/app/order/[id].tsx` (pelacakan), `src/app/order/chat/[id].tsx`, `src/features/payment/api.ts`, `src/components/kit.tsx` |
| Pesanan (tab) | — (tidak ada frame Figma; ikut design system & IA) | ✅ filter status + jumlah, kartu (foto, status berwarna, progres, tombol aksi), kosong, tarik-untuk-muat-ulang, kartu bantuan → `/help` | `src/app/(tabs)/orders.tsx`, `src/features/orders/presentation.ts`, `src/app/help.tsx` |
| Profil (tab) + Ubah profil, Ubah sandi, Syarat & Kebijakan Privasi, Hapus akun | — (tidak ada frame Figma; ikut design system & IA) | ✅ + Favorit (`/favorites`) & Bantuan (`/help`) | `src/app/(tabs)/profile.tsx`, `profile-edit.tsx`, `change-password.tsx`, `legal.tsx`, `favorites.tsx`, `help.tsx`, `src/features/profile/api.ts`, `src/features/favorites/useFavorites.ts` |
| KENALIN (edukasi material) & Inspirasi Ruangan | — (tidak ada frame Figma; ikut design system) | ✅ panduan material dari DB (`materials`), perbandingan kayu solid/olahan, info SVLK, kurasi inspirasi per ruangan | `src/app/kenalin.tsx`, `src/app/inspirasi.tsx` |

### Mitra pengrajin
| Layar | Figma node | Status | File kode |
|---|---|---|---|
| Mitra · Beranda / Detail / Ajukan harga / Update progres | section `642:4957` | 🟡 **Fase 1 app mobile** (`src/app/mitra/`): Beranda, daftar, detail, ajukan harga, update progres + tab 3 menu; Chat & Akun kerangka. Versi web (`dashboard/src/pages/*`) tetap ada | `mobile/src/app/mitra/*`, `mobile/src/features/mitra/*` |

### Backend (`supabase/`)
| Bagian | Status | File |
|---|---|---|
| Skema, RLS, RPC (quote/place/status/harga) | ✅ sudah di-push & diuji (katalog, login demo, quote_price, RLS profil) | `migrations/20261115000000_init.sql` |
| Legalitas kayu & info material (KENALIN) | ✅ sudah di-push | `migrations/20261116000000_product_details.sql` |
| Estimasi harga untuk tamu (grant `quote_price` ke anon) | ✅ sudah di-push | `migrations/20261117000000_quote_price_for_guests.sql` |
| Rumus harga opsi A (base_price = harga total ukuran standar) | ✅ sudah di-push & diuji | `migrations/20261118000000_quote_price_relative.sql` |
| Usulan harga & tenggat, tolak usulan (B4) | ✅ sudah di-push & diuji (izin user) | `migrations/20261119000000_quote_review.sql` |
| Alamat, ongkir, bayar DP (simulasi), wajib DP sebelum produksi (B5) | ✅ sudah di-push & diuji (izin user) | `migrations/20261120000000_dp_payment.sql` |
| Permintaan hapus akun | ✅ sudah di-push & diuji (izin user) | `migrations/20261121000000_account_deletion.sql` |
| Seed demo (2 akun, 5 material, 7 produk + info KENALIN) | ✅ sudah dijalankan | `seed.sql` |
| Edge Function AI desain | ✅ ditulis, belum di-deploy | `functions/ai-design/index.ts` |

---

## 2. Peta kode cepat

```
mobile/
  src/app/                 route (Expo Router) — tipis
    _layout.tsx            font Mulish, splash beranimasi, redirect onboarding, auth gate
    welcome.tsx            Get Started
    (tabs)/_layout.tsx     5 tab + TabBar kustom (pil cokelat)
  src/theme.ts             design tokens dari Figma (warna, font, radius) ← pakai ini, jangan hardcode
  src/components/          ui.tsx (Button, Field, …), TabBar.tsx, LoginPrompt.tsx
  src/features/<fitur>/    api.ts (data) + komponen per fitur: home, onboarding, catalog, customize, ar, ai, orders, auth
  assets/beranda/          aset Figma layar Beranda (ikon SVG, foto)
  assets/onboarding/       aset Splash & Get Started (tekstur kayu, meteran, hero)
  assets/katalog/          ikon & ilustrasi katalog (ilustrasi meja/rak = pengganti foto)
  assets/detail/           ikon halaman Detail Produk
  src/features/catalog/    api.ts, images.ts (foto produk + fallback), ProductCard.tsx
  assets/brand/            logo-meinhaus.png (lockup), mark-meinhaus.png (ikon) — diturunkan dari Logo_meinhaus.jpg
```

---

## 3. Keputusan & catatan penting

- **Brand**: semua "RUMAKU" di Figma diganti **meinhaus**. Logo Figma (mark "R" + wordmark) diganti `assets/brand/logo-meinhaus.png`.
  Logo dibuat transparan dari `Logo_meinhaus.jpg` (skrip PIL "color to alpha"). Ikon app/adaptive/splash native juga dari logo ini.
- **Mode tamu**: sesuai flow, app bisa dijelajah tanpa login. Login diminta saat memesan, pakai AI, buka Pesanan/Profil, atau route `order/*`.
- **Onboarding**: Get Started tampil sekali (flag `onboarding_seen_v1` di SecureStore). Splash beranimasi tampil setiap cold start (~2,7 dtk).
  Untuk melihat Get Started lagi: hapus data app / install ulang.
- **AR**: tidak bisa di dalam WebView → tombol AR membuka `viewer.html` di Chrome (WebXR) / Safari (Quick Look). Detail di SYSTEM_DESIGN §2.1.
- **Ikon SVG** dirender dengan `expo-image` (mendukung SVG + `tintColor`). Tidak perlu `react-native-svg`.
- **Font**: Mulish (400/500/600/700) via `@expo-google-fonts/mulish`, dimuat di `_layout.tsx`.
- **Animasi**: pakai `Animated` bawaan React Native (tanpa Reanimated).
- **Foto produk**: urutan sumber = thumbnail di Storage (`products.thumbnail_path`, bucket `models`) → foto demo dibundel (`src/features/catalog/images.ts` → `DEMO_PHOTOS`) → ilustrasi kategori (meja/rak).
- **Material utama** produk = material termahal yang tersedia (diurutkan di `catalog/api.ts`); dipakai di kartu, Detail, dan harga estimasi.
- **Detail Produk → Atur ukuran**: di desain, kustomisasi ukuran/material ada di layar AR (tab Ukuran/Material). Sampai AR hi-fi dibuat, tombol "Lihat di Ruanganmu", "Pesan dengan ukuran standar", dan pilihan di sheet AR membuka `/customize/[id]`.
- **Harga (opsi A, diputuskan user)**: `base_price` = harga total ukuran standar + material utama (termahal). `quote_price` = base × (luas/luas standar) × (1 + 0,5 × (harga m² material / harga m² material utama − 1)), dibulatkan ribuan. Contoh Meja Nara: Jati standar 650.000 · Mahoni 555.000 · HPL putih 433.000 · lebar 70 cm 888.000. `labor_factor` tidak dipakai lagi. Pesanan menyimpan `estimated_price` saat dibuat (snapshot) — pesanan lama tidak ikut berubah.
- **Data persisten**: semua data (akun, pesanan, event, chat) di Postgres Supabase cloud — tetap ada setelah app ditutup/HP lain. Sesi login tersimpan di SecureStore (tetap login setelah app ditutup). Yang lokal per-perangkat: flag onboarding. Belum tersimpan: favorit, draf form kustomisasi. Free tier Supabase **di-pause setelah ±7 hari tanpa aktivitas** (data aman, perlu "Restore" di dashboard) — buka project sebelum demo.
- **Jangan jalankan `seed.sql` dua kali** (bentrok id) dan jangan `db reset` ke cloud (menghapus data).
- **Supabase project**: sudah terhubung (`mobile/.env`, `dashboard/.env.local`). Bucket `models` masih kosong → preview 3D/AR belum ada model.
- **Auth**: layar auth menavigasi sendiri setelah berhasil (root layout tidak lagi auto-redirect dari `(auth)`). Pesan error Supabase diterjemahkan di `features/auth/api.ts` (`FormError`). Pemilih peran hanya tampil di `/sign-in?role=mitra` (dari "Gabung jadi Mitra"). Login Mitra: cek `profiles.role = artisan` → karena Mode Mitra app belum ada, logout lalu tawarkan buka Dashboard web (origin dari `EXPO_PUBLIC_VIEWER_URL`).
- **Sign up**: bila "Confirm email" Supabase mati → langsung masuk Beranda + toast "Akun berhasil dibuat."; bila aktif → kembali ke Masuk dengan info cek email.
- **Lupa sandi**: memanggil `resetPasswordForEmail`; tautan email membuka *Site URL* Supabase. Halaman "buat sandi baru" (deep link `meinhaus://`) belum dibuat.
- **Figma MCP (paket Starter) punya batas panggilan** — habis di sesi 7. Ambil aset/desain secukupnya; screenshot section sekaligus lebih hemat.
- **Alur pesan**: Detail ("Pesan dengan ukuran standar") / Atur ukuran ("Lanjut ke ringkasan") → `startDraft()` → `/checkout`. Draf disimpan di memori (`features/orders/draft.ts`, termasuk `requestId` idempotensi). Tamu menekan Kirim → `pendingSubmit` → `/sign-in?context=order` → setelah login/daftar kembali ke checkout dan **kirim otomatis** → `/order/sent?id=`. Daftar dalam konteks pesanan → `dismissTo("/checkout")` + toast "Akun dibuat · pesananmu sudah terkirim".
- **Asumsi B3 (cek ke Figma)**: tombol Ringkasan = "Kirim spesifikasi" / "Ubah spesifikasi"; tombol Terkirim = "Lihat status pesanan" / "Kembali ke Beranda"; ikon banner konteks = emoji 📋 (Figma: Icon/clipboard); "Dikirim ke" = "Diisi saat bayar DP" (alamat belum ada di DB); baris "Dicek lewat AR · muat di celah ±80 cm" belum ada (menunggu AR hi-fi). Nomor pesanan = `ORD-` + 6 karakter awal UUID.
- **Usulan (B4)**: `set_final_price(order, price, note, due_date)` → status `quoted`, `quote_expires_at` = +2 hari (hanya tampilan, belum ada kedaluwarsa otomatis). Pembeli: setuju = `set_order_status(accepted)`; tolak = `reject_quote(order, reason, note)` → kembali `submitted` + alasan tersimpan (dihapus saat usulan baru); "Lainnya" wajib catatan (dicek klien & server). "Perkiraan selesai" awal = `created_at + products.lead_time_days` (default 21). DP = `orders.dp_percent` (default 50%), dibulatkan ribuan.
- **Setelah setuju** belum ada layar pembayaran (B5) → diarahkan ke status pesanan + toast "Usulan disetujui. Lanjut bayar DP."
- **Ikon B4** (jam, info, tutup) digambar sederhana dengan View/teks karena aset Figma tidak terambil (kuota MCP).
- **Pembayaran (B5)**: DP = `dp_percent`% × harga furnitur (dibulatkan ribuan); **ongkir ditagih saat pelunasan** (sesuai contoh Figma). Ongkir = Rp25.000 + Rp200.000/m³ volume (`shipping_fee_for`). Rincian dari RPC `order_costs`. `pay_dp(order, address, method)` **SIMULASI** (tanpa gateway): menyalin alamat ke `orders.shipping_address`, set `dp_paid_at`, event "DP … dibayar via QRIS · Persiapan bahan". Trigger `orders_require_dp`: `accepted → in_production` ditolak bila DP belum dibayar. Pelunasan belum dibuat.
- **Alamat**: tabel `addresses` (RLS pemilik). Saat ini 1 alamat utama per pengguna (form `/address` menambah atau mengubah alamat utama).
- **Pelacakan**: `order/[id]` kini layar pelacakan (identitas, status + tahap X dari 4, stepper Persiapan Bahan → Potong & Rakit → Finishing → Siap Dikirim, info pelunasan); sebelum DP menampilkan tahapan pesanan. Chat pindah ke `order/chat/[id]`. Aksi bawah menyesuaikan status (Tinjau usulan / Bayar DP / Barang diterima / Chat / Batalkan).
- **Konfirmasi di web**: `Alert` berisi tombol tidak jalan di react-native-web → pakai `window.confirm` saat `Platform.OS === "web"`.
- **Uji web lokal**: proses `serve` yang masih jalan mengunci folder export (EBUSY) → export ke folder/port baru atau hentikan `serve` dulu.
- **Tab Pesanan & Profil tidak punya frame di [04] Prototype** (mungkin ada di [03] UI Hi-Fi/[02] Wireframe yang belum diambil karena kuota MCP). Dibuat mengikuti design system atas persetujuan user — cocokkan bila frame ditemukan.
- **Status pesanan pembeli** terpusat di `features/orders/presentation.ts` (`presentOrder`: label, warna, progres, grup filter, tombol aksi). Pakai ini untuk tampilan baru.
- **Hapus akun** = *permintaan* (`request_account_deletion`): ditolak bila ada pesanan aktif; alamat langsung dihapus; akun & data pribadi lain diproses admin ≤30 hari (anonimisasi) — belum ada proses admin otomatis. Setelah kirim → logout.
- **Halaman legal** (`/legal?doc=terms|privacy`) masih **draf** — perlu ditinjau sebelum rilis. Ikon menu Profil memakai emoji sementara.
- **EAS Build** (`mobile/eas.json`): profil `preview` = **APK** distribusi internal (install langsung di HP), `production` = AAB untuk Play Store (`autoIncrement`, versi dikelola remote). `.env` TIDAK ter-upload ke EAS (gitignored) → nilai `EXPO_PUBLIC_*` disalin ke `env` tiap profil di `eas.json` (semuanya nilai publik; anon/publishable key dilindungi RLS). Ubah `.env` → ubah juga `eas.json`. Build: `cd mobile && npx eas-cli@latest login` (sekali) → `npx eas-cli@latest build -p android --profile preview`. Build pertama menambahkan `extra.eas.projectId` ke `app.json` (commit perubahan itu).
- **Vercel**: project **meinhaus** (akun `zerithx`), production **https://meinhaus-henna.vercel.app** = dashboard mitra + `/viewer.html`. Env `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` tersimpan di Vercel (production/preview/development). Deploy ulang: `cd dashboard && npx vercel deploy --prod --yes`. `.vercelignore` mencegah `.env*` ter-upload. `mobile/.env` → `EXPO_PUBLIC_VIEWER_URL=https://meinhaus-henna.vercel.app/viewer.html` (restart `expo start` setelah ubah .env).
- **viewer.html**: hanya material bernama `wood` yang diwarnai (gagang `dark` tetap); `updateFraming()` setelah skala custom; kamera miring 30°. Screenshot headless di lebar < ~500px terpotong (keterbatasan Chrome headless, bukan bug).
- **Model 3D**: dibuat prosedural oleh `tools/models/generate_glb.py` (numpy saja) — low-poly, ukuran **persis** dimensi standar produk (meter, alas di Y=0, depan +Z), warna kayu dalam nilai LINEAR. Hasil di `tools/models/out/<id>/model.glb`, sudah di-upload ke bucket `models/<id>/model.glb` (publik, `model/gltf-binary`). Ubah dimensi/bentuk → jalankan ulang skrip lalu upload: `npx supabase --experimental storage cp --remote --yes --content-type model/gltf-binary <file> ss:///models/<id>/model.glb` (jangan `cp -r .` dari folder `out` — prefix folder ikut terbawa). Produk baru perlu `products.model_glb_path` (pengrajin bisa PATCH sendiri via RLS `products_artisan_write`).
- **USDZ (iPhone)**: tidak dibuat; viewer sengaja tanpa `ios-src` sehingga model-viewer membuat USDZ dari scene (skala & warna ikut).
- **Typed routes**: setelah menambah route baru, jalankan `npx expo start` sekali agar `.expo/types/router.d.ts` diperbarui (kalau tidak, `tsc` menolak path baru).
- **Expo Router SDK 58**: tab bar kustom menerima `{ state, descriptors, emitter, navigateToTab }` (bukan `navigation`). Tipe dari `expo-router/tabs`.
- **Cara cek visual tanpa HP**: `npx expo export --platform web` lalu screenshot dengan Chrome headless (emulasi 393×852).

---

## 4. Changelog

### 2026-12-06 · Sesi 16 — Mode Mitra di app mobile (Fase 1, Figma C1)
- **Sebab masalah**: akun `artisan` yang login lewat form biasa langsung masuk Beranda konsumen — app tidak pernah memeriksa role. Mode Mitra juga belum pernah dibuat (hanya alert "segera hadir").
- **Gating role**: `sign-in.tsx` → `userRole === "artisan"` selalu `router.replace("/mitra")`; pemilih peran "Mitra" untuk akun non-artisan tetap menampilkan pesan belum terdaftar. Alert "mode mitra segera hadir" + import `Linking`/`env` yang tidak terpakai dihapus.
- **Rute `src/app/mitra/`**: `_layout.tsx` Stack → `(tabs)/` (Beranda, Chat, Akun dengan `MitraTabBar`), plus `pesanan`, `order/[id]`, `order/[id]/harga`, `order/[id]/progres` **di luar** group tab.
  > **Bug yang diperbaiki (2026-12-06)**: awalnya semua layar mitra ada langsung di dalam folder tab, sehingga `order` diperlakukan sebagai tab ke-4 → tap kartu pesanan mencoba pindah tab, `ICONS["order"]` undefined (`<Image source={undefined}>`) → layar "glitch" dan tidak berpindah. `MitraTabBar` kini punya `FALLBACK_ICON`.
- **Komponen & data**: `components/MitraTabBar.tsx` (3 menu: Pesanan/Chat/Akun), `features/mitra/api.ts` (`useArtisanDashboard`, `useArtisanOrders`, `useSetFinalPrice`, `useArtisanSetStatus`, `useAcceptOrder`, `artisanErrorText`), `features/mitra/useArtisanProfile.ts`.
- **Migration `20261123000002_accept_at_estimate.sql`**: RPC `accept_order_at_estimate(order)` — pengrajin menerima pesanan pada `estimated_price`, `due_date` = tanggal pesanan + `lead_time_days` (default 21). Sebelumnya transisi `submitted → accepted` **tidak ada** untuk pengrajin sehingga tombol "Terima Pesanan" di Figma mustahil.
- **Migration `20261123000000_table_grants.sql`**: GRANT tabel untuk `anon`/`authenticated`/`service_role` + `usage on schema public` (Supabase cloud baru tidak auto-grant → katalog kosong, Edge Function `catalog unavailable`).
- **Migration `20261123000001_product_model_paths.sql`**: isi `model_glb_path` Meja Rak Sela & Meja Makan Aruna (sebelumnya NULL → tombol AR no-op).
- **Diuji via REST sebagai `pengrajin@demo.test`**: sapaan "Mebel Darto Jepara", daftar pesanan, `set_final_price` (submitted→quoted, Rp700.000), `accept_order_at_estimate` (submitted→accepted, Rp650.000, tenggat 27 Des), `set_order_status` ke produksi **ditolak** trigger DP. Typecheck lolos.
- **Catatan (belum dikerjakan)**: pembatalan pesanan oleh pembeli hanya diizinkan saat `submitted`/`quoted` (bukan `accepted`); foto progres dari mitra belum diunggah (butuh UI upload `order-photos`); layar Akun mitra masih kerangka.

### 2026-12-06 · Sesi 17 — Perbaikan temuan UI Mitra
- **Bug progres ("Gagal menyimpan")**: `progres.tsx` menghitung langkah berikutnya dengan `STEPS[currentIdx + 1]`, padahal `currentIdx` sudah menunjuk tahap saat ini → melompati satu tahap (`accepted` minta `finishing`, `in_production` minta `shipped`). Backend menolak transisi itu sehingga selalu gagal. Diganti `nextStepFor(status)` + `ORDER_OF.accepted = -1` (produksi belum mulai). RPC-nya sendiri sudah benar (diuji: `accepted → in_production` = HTTP 204).
- **Chat mitra tidak pernah ada**: tab Chat hanya teks placeholder sejak dibuat. Ditambah `features/mitra/chat.ts` (`useMitraChatThreads`, `useOrderMessages` + realtime, `useSendMitraMessage`), `mitra/(tabs)/chat.tsx` (daftar percakapan), `mitra/chat/[id].tsx` (ruang chat dua arah), dan tombol "Chat pembeli" di detail pesanan. Data pesan sudah ada di DB dan lolos RLS `messages_select` — sebelumnya murni belum ada UI-nya.
- **Profil "kadang bukan siapa yang login"**: `signOut()` hanya memanggil `supabase.auth.signOut()` tanpa membersihkan cache React Query, sehingga `["profile","me"]`, pesanan, dan role milik akun lama ikut tersaji ke akun berikutnya. `signOut()` + `onAuthStateChange` (`useSession`) kini memanggil `queryClient.clear()`.
- **Diuji**: typecheck lolos; `set_order_status` accepted→in_production 204; 3 pesan di order `452ebd25` terbaca sebagai pengrajin.

### 2026-12-01 · Sesi 15 — Foto Progres Pelacakan, UI Desainin (Gemini AI), KENALIN, Inspirasi, Favorit & Bantuan (di atas `feat/ar-tuning`)
- **Foto progres & QC di pelacakan pembeli**: `useOrderPhotoUrls()` (`src/features/orders/api.ts`, signed URL bucket privat `order-photos`) + thumbnail inline per tahap, galeri foto progres, dan modal preview layar penuh di `src/app/order/[id].tsx`.
- **UI Tab Desainin**: `src/app/(tabs)/desainin.tsx` terhubung ke `src/features/desainin/api.ts` (`pickRoomPhoto`, `useDesainin` → Edge Function `desainin` Gemini AI + fallback aturan) — unggah/ambil foto ruangan, pilih ruangan, isi ukuran ruang (m) & kebutuhan → daftar rekomendasi produk yang bisa langsung diteruskan ke `/customize/[id]` atau `/checkout`.
- **KENALIN & Inspirasi Ruangan**: `src/app/kenalin.tsx` (`useMaterials()` dari tabel `materials`, perbandingan kayu solid vs olahan, info SVLK, tips perawatan) dan `src/app/inspirasi.tsx` (kurasi produk & tips per ruangan), terhubung dari Beranda & Detail Produk.
- **Favorit / Wishlist**: `src/features/favorites/useFavorites.ts` (persisten lokal via SecureStore/localStorage + sinkron React Query) + `src/app/favorites.tsx`, terhubung di `ProductCard`, Beranda (`Recommendations`), Detail Produk, dan Profil.
- **Pusat Bantuan**: `src/app/help.tsx` (FAQ interaktif + kontak Tim meinhaus), menggantikan alert "segera hadir" di tab Pesanan & Profil.
- **Paket baru**: `expo-image-picker`, `expo-image-manipulator` (via `npx expo install`).

### 2026-11-16 · Sesi 14 — Persiapan build APK (EAS) & saran commit
- User: AR di HP **berhasil**. User akan commit git sendiri (saran pesan commit diberikan di chat).
- `mobile/eas.json` dibuat (profil `preview` APK & `production` AAB, env publik). Menunggu user login Expo untuk `eas build`.

### 2026-11-16 · Sesi 13 — Deploy Vercel
- User login Vercel; project `meinhaus` di-link, env Supabase diset, deploy production **https://meinhaus-henna.vercel.app** (dashboard, `/viewer.html`, rewrite SPA dicek 200; Supabase URL tertanam di build).
- `viewer.html`: warnai hanya material kayu, framing ulang setelah skala, sudut kamera miring — diuji live dengan model asli (warna mahoni + lebar 1,5×, lemari HPL putih).
- `mobile/.env` & `.env.example` → `EXPO_PUBLIC_VIEWER_URL` asli. `.vercel` masuk `.gitignore`, `dashboard/.vercelignore` dibuat.
- Sisa langkah user: Supabase **Auth → URL Configuration → Site URL** = `https://meinhaus-henna.vercel.app`; uji tombol AR di HP Android (Chrome + Google Play Services for AR).

### 2026-11-16 · Sesi 12 — Model 3D (.glb) & persiapan Vercel
- `tools/models/generate_glb.py`: generator GLB tanpa dependensi 3D; 7 model (meja kerja + laci, rak buku 4 susun, lemari 2 pintu, kursi makan, meja samping 2 laci, meja rak, meja makan), 6–8 KB/model; divalidasi ukuran bounding box = dimensi produk; dirender dengan model-viewer untuk cek visual.
- Di-upload ke Supabase Storage `models/<id>/model.glb` (izin user) + `model_glb_path` diisi untuk Meja Rak Sela & Meja Makan Aruna (via akun pengrajin). Semua 7 URL publik dicek 200.
- Vercel: CLI siap (`npx vercel`), menunggu user login (`npx vercel login`) untuk deploy dashboard + `viewer.html`.

### 2026-11-16 · Sesi 11 — Tab Pesanan & Profil
- Tab Pesanan: judul, chip filter (Semua / Perlu tindakan / Berjalan / Selesai / Dibatalkan + jumlah), kartu pesanan dengan status berwarna, progres & tombol aksi kontekstual, tampilan kosong, pull-to-refresh, kartu "Butuh bantuan?" (chat Tim meinhaus segera hadir).
- Tab Profil: kartu identitas (inisial, nama, email, HP, Ubah), ringkasan pesanan, menu Akun (alamat, ubah sandi), Aktivitas (pesanan, favorit-segera), Info & bantuan (bantuan, S&K, Kebijakan Privasi), Keluar, Hapus akun (kartu permintaan + alasan).
- Layar baru: `/profile-edit`, `/change-password`, `/legal`. Tautan S&K/Kebijakan di Daftar kini membuka `/legal`.
- `LoginPrompt` tamu didesain ulang (logo, Masuk, Buat akun).
- Migration `20261121000000_account_deletion.sql` (di-push dengan izin user). Diuji: hapus akun ditolak saat ada pesanan aktif; alamat tetap ada.
- Diuji screenshot web data asli (tamu, pesanan, filter perlu tindakan, profil, hapus akun error, kebijakan privasi).

### 2026-11-15 · Sesi 10 — Pembayaran DP & Pelacakan (B5)
- Migration `20261120000000_dp_payment.sql` (di-push dengan izin user): tabel `addresses` + RLS, kolom `orders.shipping_fee/shipping_address/payment_method/dp_amount/dp_paid_at`, fungsi `shipping_fee_for`, RPC `order_costs`, `pay_dp` (simulasi), trigger wajib DP sebelum produksi.
- App: Konfirmasi Pesanan & Alamat (`/payment/[id]`), form alamat (`/address`), Bayar DP (`/payment/[id]/dp`, QRIS/VA/E-wallet + konfirmasi simulasi), Pesanan Berhasil Dibuat (`/payment/[id]/success`), Pelacakan Progres (`/order/[id]` ditulis ulang), Chat (`/order/chat/[id]`). "Ya, Setujui" di Tinjau Usulan kini → Konfirmasi Pesanan.
- Komponen bersama `src/components/kit.tsx` (AppBar, Card, Row, Divider, BottomActions, Btn).
- Dashboard: kartu "Pembayaran & pengiriman" (DP, ongkir, alamat kirim); "Mulai produksi" disembunyikan sampai DP dibayar.
- Fix: kolom ganda form alamat melebar di web (`minWidth: 0`).
- Diuji: E2E web data asli (setujui → alamat → bayar QRIS → berhasil → lacak) + API (produksi sebelum DP ditolak, pengrajin tak bisa bayar atas nama pembeli, rincian biaya).
- Data demo untuk dicoba user (akun `konsumen@demo.test`): **ORD-936A12** Meja Samping Nara — DP sudah dibayar (Persiapan bahan; pengrajin bisa "Mulai produksi" dari dashboard); **ORD-804195** Kursi Makan Aruna — disetujui, **menunggu DP**; **ORD-1394B5** Meja Kerja Minimalis — **menunggu persetujuan** usulan Rp550.000.
- Catatan: sesi sempat terputus karena laptop crash; file diverifikasi utuh sebelum dilanjutkan.

### 2026-11-15 · Sesi 9 — Tinjau Usulan Harga & Tenggat (B4)
- Migration `20261119000000_quote_review.sql` (di-push dengan izin user): `orders.due_date/quote_note/quote_expires_at/dp_percent/rejection_reason/rejection_note`, `products.lead_time_days`, `set_final_price` versi baru (+tenggat), RPC `reject_quote`.
- App: layar `/quote/[id]` (status, kartu pesanan & mitra, ringkasan perubahan sebelum→usulan, alasan pengrajin, batas waktu, info pembayaran, 3 aksi), sheet Setujui (rincian, konsekuensi, info) & sheet Tolak (chip alasan, catatan, konsekuensi, Kirim/Kembali/Batalkan pesanan).
- Beranda (login): badge jumlah usulan di lonceng, banner usulan, kartu "Pesanan aktif" dengan progres.
- Layar pesanan: tombol "Tinjau usulan"; info bila usulan sebelumnya ditolak.
- Dashboard mitra: input tenggat (date) + alasan perubahan, tombol "Ajukan harga & tenggat", kartu alasan penolakan pembeli, tampil tenggat.
- Diuji: API (ajukan usulan, validasi "lainnya", larangan pengrajin menolak atas nama pembeli) + screenshot web data asli. Pesanan uji ORD-936A12 sekarang **menunggu persetujuan** (Rp720.000, tenggat 20 Des 2026) — siap dicoba di HP.

### 2026-11-15 · Sesi 8 — Ringkasan Pesanan (B3)
- `/checkout` Ringkasan pesanan: kartu produk (badge ukuran standar/custom), spesifikasi (P×L×T, kayu, finishing, pengrajin, dikirim ke), estimasi harga dari server, catatan, info "belum ada pembayaran", aksi bawah.
- Login konteks pesanan: banner "Masuk untuk melanjutkan pesanan" di `/sign-in?context=order`; daftar ikut membawa konteks.
- `/order/sent` Spesifikasi terkirim: ikon sukses, nama bengkel, nomor pesanan, 5 tahapan (selesai/aktif/menunggu dari status pesanan), "Lihat status pesanan", "Kembali ke Beranda"; toast bila akun baru dibuat.
- Query pesanan kini ikut `artisans(workshop_name)`.
- Diuji end-to-end di web terhadap Supabase asli (tamu → ringkasan → login → terkirim otomatis); membuat 1 pesanan uji untuk `konsumen@demo.test` (ORD-936A12).
- Figma MCP masih terkena batas kuota → layar dibangun dari metadata tersimpan (teks/ukuran/urutan).

### 2026-11-15 · Sesi 7 — Login, Sign Up, Lupa sandi (Figma 642:648)
- Komponen auth sesuai design system: `AuthInput` (48 px, error border 2 px + teks, tombol mata), `PrimaryButton` (state "Memproses…"), `OutlineButton`, `OrDivider`, `BackButton`, `RoleOption`, `SwitchFooter`.
- Masuk: logo meinhaus, lupa sandi, Google (Alert belum aktif), "Lihat-lihat dulu tanpa akun", mode Mitra (pilih peran, "Masuk sebagai Mitra", "Belum jadi mitra? Daftar").
- Buat akun: nama, email, sandi (hint 8 karakter), checkbox persetujuan wajib, error "Email ini sudah terdaftar. Masuk", toast sukses global (`ToastHost` di root layout).
- Lupa sandi + state "Cek emailmu" (kirim ulang, kembali ke Masuk).
- Get Started → "Gabung jadi Mitra" kini membuka Masuk mode Mitra.
- Diuji di build web terhadap Supabase asli: sandi salah, email terdaftar, mode Mitra, lupa sandi.
- Aset: `assets/auth/*` (mata, tas belanja, kunci pas, centang).

### 2026-11-15 · Sesi 6 — Rumus harga opsi A
- Migration `20261118000000_quote_price_relative.sql` di-push (dengan izin user) & diuji via API sebagai tamu.
- Uji alur oleh user: pesan + chat dua arah berhasil; pesanan uji tersimpan (status `submitted`, estimasi lama 2.204.000 karena dibuat sebelum rumus baru).

### 2026-11-15 · Sesi 5 — Supabase tersambung
- User sudah `db push` + menjalankan `seed.sql`. Uji asap via REST: katalog anon OK (7 produk), login 2 akun demo OK, `quote_price` OK, RLS profil OK, bucket `models` kosong.
- Migration baru `20261117000000_quote_price_for_guests.sql`: tamu bisa melihat estimasi harga di Detail Produk.

### 2026-11-15 · Sesi 4 — Sheet AR, Jelajahi, Detail Produk
- Sheet "Pilih furnitur untuk AR" (Figma `642:1555`) dari tombol **Coba AR** di Beranda: scrim, grabber, 3 pilihan produk (yang berfoto didahulukan), "Cari di katalog".
- Jelajahi hi-fi (`642:1739`): judul, cari (filter langsung), chip kategori, jumlah hasil, grid 2 kolom `ProductCard` (foto/ilustrasi, tombol simpan, material · pengrajin, harga).
- Detail Produk hi-fi (`642:1820`): galeri, tombol kembali/simpan mengambang, subjudul (material · highlight · pengrajin), harga estimasi dari server (`quote_price` ukuran standar), label legalitas kayu, kartu ukuran standar, KENALIN (deskripsi & tag material), ajakan AR, 2 tombol aksi bawah.
- Panel kustomisasi lama dipindah ke `src/app/customize/[id].tsx`.
- Tab bar: ikon aktif/tidak aktif berbeda untuk Beranda & Jelajahi (sesuai Figma).
- Database: migration baru `20261116000000_product_details.sql` (`products.wood_legality`, `products.highlights`, `materials.description/is_solid/tags`) + seed diperbarui (2 produk meja baru).
- Aset: `assets/katalog/*`, `assets/detail/*`, ikon nav tambahan, `chevron-kanan.svg`.

### 2026-11-15 · Sesi 3 — Splash, Get Started, logo meinhaus, dokumen progres
- Splash beranimasi 4 fase sesuai Figma: tekstur kayu, logo meinhaus + tagline, meteran ditarik 0 → 1000 cm dengan garis progres, meteran ditarik balik, logo naik & memudar.
- Layar Get Started (`/welcome`): gradien atas, hero ruangan (poster video Figma), tepi meteran, judul, tombol **Mulai** (→ Beranda sebagai tamu), **Masuk**, **Gabung jadi Mitra** (masih Alert "segera hadir").
- Logo: `Logo_meinhaus.jpg` → `assets/brand/logo-meinhaus.png` & `mark-meinhaus.png` (transparan). Ikon app, ikon adaptif Android (+monokrom), favicon, dan splash native (`expo-splash-screen`, latar `#FFFDFA`) diperbarui.
- `_layout.tsx`: splash native ditahan sampai font siap → splash beranimasi → redirect ke `/welcome` untuk pengguna baru.
- Paket baru: `expo-splash-screen`.
- Dokumen ini (`docs/PROGRESS.md`) dibuat + aturan di `CLAUDE.md` untuk selalu memperbaruinya.

### 2026-11-15 · Sesi 2 — Beranda dari Figma, rebrand meinhaus, mode tamu
- Layar Beranda sesuai Figma `642:1391`: sapaan, notifikasi, cari, kartu Desainin (gradien + ilustrasi), kartu Coba AR, kategori, rekomendasi (dari DB), KENALIN, inspirasi ruangan.
- Tab bar kustom berbentuk pil dengan 5 menu (Beranda, Jelajahi, Desainin, Pesanan, Profil).
- `src/theme.ts` (token warna/font Figma) dan `ui.tsx` disesuaikan; nama app → meinhaus.
- Mode tamu + `LoginPrompt` untuk Pesanan/Profil.
- Seed: produk "Kursi Makan Aruna" & "Meja Samping Nara".
- Paket baru: `expo-image`, `expo-linear-gradient`, `expo-font`, `@expo-google-fonts/mulish`, `react-native-web`.

### 2026-11-15 · Sesi 1 — Scaffold & system design
- Monorepo: `mobile/` (Expo SDK 58 + Expo Router), `dashboard/` (Vite + React), `supabase/` (migration, seed, Edge Function).
- System design (`docs/SYSTEM_DESIGN.md`), `CLAUDE.md`, `README.md`.
- Fitur dasar: auth, katalog, kustomisasi + estimasi harga server, AR viewer, AI desainer, order + timeline realtime + chat, dashboard mitra.

---

## 5. Langkah berikutnya (prioritas)

1. **Pelunasan** (bayar sisa 50% + ongkir saat produksi selesai, migration SQL baru + layar bayar pelunasan + update dashboard).
2. **Mode Mitra Fase 2**: unggah foto progres (`order-photos`), Chat mitra dua arah, layar Akun lengkap (portofolio/SVLK/pencairan), lalu samakan `dashboard/` web atau pensiunkan.
3. **Build APK terbaru** via EAS (`preview`) setelah merge `feat/ar-tuning` & `feat/pembeli-lengkap`.
4. Google OAuth, halaman buat sandi baru, galeri multi-foto, dan pencocokan ulang visual B3–B5 dengan Figma bila diperlukan.

## 6. Cara cek sebelum menyatakan selesai
```bash
cd mobile && npx tsc --noEmit && npx expo-doctor
cd mobile && npx expo export --platform android --output-dir <tmp>   # pastikan bundle OK
cd dashboard && npm run build
```
