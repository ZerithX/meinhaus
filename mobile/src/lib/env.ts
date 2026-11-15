// Hanya nilai PUBLIK boleh ada di sini (EXPO_PUBLIC_* ikut ter-bundle ke app).
// Jangan pernah menaruh service role key / API key AI di app.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env ${name}. Salin .env.example ke .env.`);
  return value;
}

export const env = {
  supabaseUrl: required("EXPO_PUBLIC_SUPABASE_URL", process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: required("EXPO_PUBLIC_SUPABASE_ANON_KEY", process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  // URL halaman viewer.html (di-host bersama dashboard, wajib HTTPS untuk AR)
  viewerUrl: required("EXPO_PUBLIC_VIEWER_URL", process.env.EXPO_PUBLIC_VIEWER_URL),
};
