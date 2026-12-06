import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Role } from "@/features/auth/api";

/** Role akun saat ini (dipakai untuk memilih Mode Pembeli vs Mode Mitra). */
export function useMyRole(enabled = true) {
  return useQuery({
    queryKey: ["my-role"],
    enabled,
    staleTime: 1000 * 60 * 5,
    queryFn: async (): Promise<Role | null> => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data, error } = await supabase.from("profiles").select("role").eq("id", u.user.id).single();
      if (error) throw error;
      return (data?.role as Role | undefined) ?? null;
    },
  });
}

/** Nama bengkel + nama pemilik untuk sapaan Beranda Mitra. */
export function useArtisanProfile(enabled = true) {
  return useQuery({
    queryKey: ["artisan-profile"],
    enabled,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const [{ data: profile }, { data: artisan }] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", u.user.id).single(),
        supabase.from("artisans").select("workshop_name, city, is_verified").eq("id", u.user.id).single(),
      ]);
      return {
        fullName: profile?.full_name ?? null,
        workshopName: artisan?.workshop_name ?? null,
        city: artisan?.city ?? null,
        isVerified: artisan?.is_verified ?? false,
      };
    },
  });
}
