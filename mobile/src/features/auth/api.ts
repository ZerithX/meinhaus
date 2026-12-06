import { AuthError } from "@supabase/supabase-js";
import { z } from "zod";
import { queryClient } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";

const email = z.string().trim().min(1, "Email wajib diisi.").email("Format email belum benar.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap wajib diisi.").max(80),
  email,
  password: z.string().min(8, "Minimal 8 karakter."),
  agreed: z.literal(true, { error: "Centang persetujuan untuk melanjutkan." }),
});

export const emailSchema = z.object({ email });

export type Role = "consumer" | "artisan" | "admin";

/** Error yang sudah diterjemahkan untuk ditampilkan di field tertentu. */
export class FormError extends Error {
  constructor(public field: "email" | "password" | "form", message: string) { super(message); }
}

function translate(error: AuthError): FormError {
  const code = error.code ?? "";
  if (code === "invalid_credentials" || /invalid login credentials/i.test(error.message))
    return new FormError("password", "Email atau kata sandi salah. Coba lagi atau pilih Lupa kata sandi.");
  if (code === "email_not_confirmed")
    return new FormError("email", "Email belum dikonfirmasi. Cek kotak masuk emailmu.");
  if (code === "user_already_exists" || /already registered/i.test(error.message))
    return new FormError("email", "Email ini sudah terdaftar.");
  if (code === "weak_password") return new FormError("password", "Kata sandi terlalu lemah. Minimal 8 karakter.");
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit")
    return new FormError("form", "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.");
  return new FormError("form", "Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
}

export async function getMyRole(): Promise<Role | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data } = await supabase.from("profiles").select("role").eq("id", u.user.id).single();
  return (data?.role as Role | undefined) ?? null;
}

export async function signIn(c: { email: string; password: string }): Promise<Role | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: c.email.trim(), password: c.password });
  if (error) throw translate(error);
  return getMyRole();
}

/**
 * Daftar akun pembeli. Role selalu 'consumer' (diset trigger di DB), tidak bisa dipilih dari klien.
 * @returns `signedIn: false` bila Supabase mewajibkan konfirmasi email (sesi belum ada).
 */
export async function signUp(c: { fullName: string; email: string; password: string }) {
  const { data, error } = await supabase.auth.signUp({
    email: c.email.trim(),
    password: c.password,
    options: { data: { full_name: c.fullName.trim() } },
  });
  if (error) throw translate(error);
  // Saat konfirmasi email aktif, Supabase tidak membocorkan email terdaftar: user tanpa identities.
  if (data.user && data.user.identities?.length === 0) throw new FormError("email", "Email ini sudah terdaftar.");
  return { signedIn: !!data.session };
}

export async function requestPasswordReset(emailAddress: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(emailAddress.trim());
  if (error) throw translate(error);
}

export async function signOut() {
  await supabase.auth.signOut();
  // Cache React Query menahan data akun sebelumnya (profil, pesanan, role).
  // Tanpa ini, login dengan akun lain sempat menampilkan data pemilik lama.
  queryClient.clear();
}
