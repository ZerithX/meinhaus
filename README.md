# meinhaus — Furnitur Custom + AR

Monorepo prototipe: app konsumen (Expo), dashboard mitra pengrajin (web), backend Supabase.
Desain sistem: [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md). Aturan untuk AI: [`CLAUDE.md`](CLAUDE.md).

Status pengerjaan & langkah berikutnya: [`docs/PROGRESS.md`](docs/PROGRESS.md).

**Live:** dashboard mitra & viewer AR → https://meinhaus-henna.vercel.app (`/viewer.html`).

## 0. Checklist yang perlu kamu siapkan sendiri

Hal-hal ini butuh akun, login, atau perangkat milikmu, jadi tidak bisa dikerjakan AI:

| # | Yang disiapkan | Kenapa | Wajib? |
|---|---|---|---|
| 1 | **Expo Go** di HP Android (Play Store) | Menjalankan app tanpa build | Wajib |
| 2 | **Akun Supabase** + project baru | Database, login, storage | Wajib |
| 3 | Isi **`.env`** mobile & **`.env.local`** dashboard (URL + anon key Supabase) | App tahu harus terhubung ke mana | Wajib |
| 4 | `npx supabase login` → `link` → `db push`, lalu jalankan `seed.sql` | Membuat tabel & data demo | Wajib |
| 5 | Di Supabase: **Authentication → Providers → Email → matikan "Confirm email"** (untuk demo) | Supaya daftar akun bisa langsung login tanpa cek email | Disarankan |
| 6 | **Model 3D `.glb`** per produk → upload ke bucket `models` | Tanpa model, preview 3D/AR kosong | Untuk demo AR |
| 7 | **Akun Vercel/Netlify** → deploy folder `dashboard` | `viewer.html` harus HTTPS agar AR jalan | Untuk demo AR |
| 8 | **API key Anthropic** (console.anthropic.com, berbayar) → `supabase secrets set` | Fitur AI desainer | Opsional |
| 9 | Cek HP Android mendukung **Google Play Services for AR** | Syarat AR di Chrome | Untuk demo AR |
| 10 | iPhone teman + Expo Go | Uji iOS / AR Quick Look | Opsional |
| 11 | Supabase **Authentication → URL Configuration → Site URL** = domain dashboard (Vercel) | Tautan email lupa sandi/konfirmasi mengarah ke situ | Disarankan |
| 12 | Google OAuth (Google Cloud Console + Supabase provider Google) | Tombol "Masuk dengan Google" | Opsional |
| 13 | Akun **Expo (EAS)**; Apple Developer (US$99/th) hanya bila rilis iOS | Build APK/IPA | Nanti |

> Perintah di bawah ditulis untuk Git Bash. Di PowerShell, ganti `cp a b` dengan `Copy-Item a b`.

## 1. Prasyarat
- Node.js 20+ (sudah: v22), Git
- Akun [Supabase](https://supabase.com) (gratis)
- HP Android dengan **Expo Go**; iPhone teman juga cukup pakai Expo Go
- Opsional untuk Supabase lokal: Docker Desktop. Tanpa Docker, langsung pakai project cloud.

## 2. Setup Supabase (cloud, paling cepat)
1. Buat project baru di dashboard Supabase → catat **Project URL** dan **anon key** (Settings → API).
2. Hubungkan & push skema:
   ```bash
   npx supabase login
   npx supabase init            # sekali saja, membuat supabase/config.toml
   npx supabase link --project-ref <project-ref>
   npx supabase db push         # menjalankan semua file di supabase/migrations (urut nama)
   ```
   Jika `db push` gagal, kirim pesan error-nya ke AI — skema belum pernah diuji di Supabase sungguhan.
3. Data contoh: buka **SQL Editor** → tempel isi `supabase/seed.sql` → Run.
   Akun demo: `pengrajin@demo.test` / `konsumen@demo.test`, password `password123`. **Hapus sebelum produksi.**
4. Upload model 3D ke bucket `models` dengan path `<product_id>/model.glb`
   (id produk ada di `seed.sql`). Sumber model: Sketchfab (lisensi CC), Poly Haven; rapikan di Blender,
   ekspor **glTF Binary (.glb)** dalam **meter** dengan ukuran = dimensi default produk, < 5 MB.
5. Edge Function AI:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   # opsional, model yang lebih murah:  npx supabase secrets set AI_MODEL=claude-haiku-5-5
   npx supabase functions deploy ai-design
   ```

## 3. Dashboard pengrajin (+ viewer AR)
```bash
cd dashboard
cp .env.example .env.local     # isi URL & anon key
npm install
npm run dev                    # http://localhost:5173 → login pengrajin@demo.test
```
Deploy ke **Vercel/Netlify** (gratis) agar `https://<domain>/viewer.html` tersedia lewat HTTPS. Ini wajib untuk AR.

## 4. App mobile
```bash
cd mobile
cp .env.example .env           # isi URL, anon key, EXPO_PUBLIC_VIEWER_URL
npm install
npx expo start                 # scan QR dengan Expo Go
```
- **Android**: tombol AR membuka Chrome (WebXR). HP harus mendukung *Google Play Services for AR*.
- **iOS**: tombol AR membuka Safari → AR Quick Look (dari iPhone teman).
- Build APK/IPA nanti: `npx eas-cli@latest build -p android --profile preview` (iOS butuh akun Apple Developer).

## 5. Alur demo
0. Buka app → splash → **Get Started** → *Mulai* (masuk sebagai tamu) → Beranda.
1. Beranda → *Coba AR* / Jelajahi → Detail Produk → *Lihat di Ruanganmu* → atur ukuran/material → lihat 3D → **AR** (login diminta saat memesan).
2. (Opsional) Tanya AI desainer → form terisi otomatis.
3. Kirim pesanan → pengrajin melihatnya di dashboard (tab *Perlu tindakan*) → kirim harga final.
4. Konsumen setujui harga → pengrajin update produksi + foto → timeline konsumen berubah realtime.
