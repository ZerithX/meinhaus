import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/lib/supabase";

export interface MyProfile {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: "consumer" | "artisan" | "admin";
  created_at: string;
}

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  phone: z.string().trim().regex(/^([0-9+ -]{8,20})?$/, "Nomor HP belum benar (8–20 angka).").optional(),
});

export const passwordSchema = z.object({
  password: z.string().min(8, "Minimal 8 karakter."),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { message: "Kata sandi tidak sama.", path: ["confirm"] });

export function useMyProfile(enabled = true) {
  return useQuery({
    queryKey: ["profile", "me"],
    enabled,
    queryFn: async (): Promise<MyProfile | null> => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data, error } = await supabase.from("profiles")
        .select("id, full_name, phone, role, created_at").eq("id", u.user.id).single();
      if (error) throw error;
      return { ...(data as Omit<MyProfile, "email">), email: u.user.email ?? null };
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: z.infer<typeof profileSchema>) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("not authenticated");
      const { error } = await supabase.from("profiles")
        .update({ full_name: input.full_name, phone: input.phone || null }).eq("id", u.user.id);
      if (error) throw error;
      // Sapaan Beranda membaca nama dari metadata sesi → samakan.
      await supabase.auth.updateUser({ data: { full_name: input.full_name } });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}

export async function changePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") throw new Error("Kata sandi baru harus berbeda dari yang lama.");
    if (error.code === "weak_password") throw new Error("Kata sandi terlalu lemah.");
    if (error.code === "reauthentication_needed") throw new Error("Demi keamanan, keluar lalu masuk lagi sebelum mengubah sandi.");
    throw new Error("Gagal mengubah kata sandi. Coba lagi.");
  }
}

/** Permintaan hapus akun. Ditolak server bila masih ada pesanan aktif. */
export async function requestAccountDeletion(reason?: string) {
  const { error } = await supabase.rpc("request_account_deletion", { p_reason: reason ?? null });
  if (error) {
    if (/active orders/.test(error.message)) {
      throw new Error("Masih ada pesanan yang berjalan. Selesaikan atau batalkan pesanan dulu sebelum menghapus akun.");
    }
    throw new Error("Gagal mengirim permintaan. Coba lagi.");
  }
}
