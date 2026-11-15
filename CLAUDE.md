# meinhaus — platform furnitur custom + AR

Konsumen urban memesan furnitur custom dari pengrajin lokal: AR preview skala 1:1, kustomisasi
dimensi/material, AI design assistant, tracking produksi transparan. Arsitektur lengkap:
`docs/SYSTEM_DESIGN.md` — baca dulu sebelum mengubah struktur.

**Mulai setiap sesi dengan membaca `docs/PROGRESS.md`** (status layar Figma → kode, keputusan, langkah berikutnya).
**Setiap selesai mengerjakan perubahan, WAJIB perbarui `docs/PROGRESS.md`**: tambah entri Changelog
(tanggal, apa yang dibuat, file, paket baru), perbarui tabel status & "Langkah berikutnya".

## Desain (Figma)
- File: `https://www.figma.com/design/Hos7Ri4Hp7ZBVyUeCjUy0p/` → halaman **[04] Prototype**. Node id tiap layar ada di PROGRESS.md.
- Brand di Figma masih "RUMAKU" → selalu ganti menjadi **meinhaus**; logo pakai `mobile/assets/brand/`.
- Pakai token di `mobile/src/theme.ts` (warna, font Mulish). Aset Figma diunduh ke `mobile/assets/<layar>/`, jangan pakai URL Figma sementara.

## Struktur
- `mobile/` — app konsumen, Expo (SDK 58) + Expo Router + TypeScript. Baca `mobile/AGENTS.md`.
  - `src/app/` hanya route (tipis). Logika data di `src/features/<fitur>/api.ts`. UI generik di `src/components/`.
- `dashboard/` — dashboard mitra pengrajin, Vite + React + TS. `public/viewer.html` = viewer 3D/AR bersama.
- `supabase/migrations/` — skema, RLS, RPC. `supabase/functions/` — Edge Functions (Deno).

## Aturan wajib
1. **Keamanan data**: setiap tabel baru WAJIB `enable row level security` + policy. Jangan buat policy `using (true)` untuk data milik user.
2. **Mutasi pesanan hanya lewat RPC** (`place_order`, `set_final_price`, `set_order_status`). Jangan tambah policy INSERT/UPDATE di `orders`/`order_events`.
3. **Harga dihitung di server** (`quote_price`). Klien hanya menampilkan.
4. **Secret** (`ANTHROPIC_API_KEY`, service role key) hanya di Supabase secrets. Di klien hanya `EXPO_PUBLIC_*` / `VITE_*` publik.
5. Perubahan skema = file migration baru (`supabase migration new <nama>`), jangan edit migration lama yang sudah di-push.
6. Mobile: pasang paket dengan `npx expo install`, bukan `npm install` (kecuali paket JS murni bila expo install gagal).
7. Validasi input dengan Zod di klien dan constraint/cek di SQL.
8. Teks UI dalam Bahasa Indonesia.

## Status pesanan
`submitted → quoted → accepted → in_production → finishing → shipped → completed` (+ `rejected`, `cancelled`).
Aturan transisi ada di `set_order_status()`; cermin label di `*/src/types/domain.ts`.

## Perintah
```bash
# mobile
cd mobile && npx expo start          # scan QR (Expo Go cukup; AR dibuka di browser)
cd mobile && npx tsc --noEmit && npx expo-doctor
# dashboard
cd dashboard && npm run dev | npm run build | npm run lint
# supabase
npx supabase start | npx supabase db reset | npx supabase functions serve ai-design
```
Sebelum menyatakan selesai: typecheck mobile + build dashboard harus lolos.
