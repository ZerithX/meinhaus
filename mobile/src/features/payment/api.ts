import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/lib/supabase";

export interface Address {
  id: string;
  recipient_name: string;
  phone: string;
  street: string;
  district: string | null;
  city: string;
  province: string | null;
  postal_code: string | null;
  is_default: boolean;
}

export type PaymentMethod = "qris" | "va" | "ewallet";
export const PAYMENT_LABEL: Record<PaymentMethod, string> = { qris: "QRIS", va: "Virtual Account", ewallet: "E-wallet" };

export const addressSchema = z.object({
  recipient_name: z.string().trim().min(2, "Nama penerima wajib diisi.").max(80),
  phone: z.string().trim().regex(/^[0-9+ -]{8,20}$/, "Nomor HP belum benar (8–20 angka)."),
  street: z.string().trim().min(5, "Tulis alamat lengkap (jalan, nomor, RT/RW).").max(200),
  district: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2, "Kota/kabupaten wajib diisi.").max(80),
  province: z.string().trim().max(80).optional(),
  postal_code: z.string().trim().regex(/^([0-9]{5})?$/, "Kode pos 5 angka.").optional(),
});
export type AddressInput = z.infer<typeof addressSchema>;

export function formatAddress(a: Pick<Address, "street" | "district" | "city" | "province" | "postal_code">) {
  return [a.street, a.district, a.city, a.province, a.postal_code].filter(Boolean).join(", ");
}

export function useDefaultAddress(enabled = true) {
  return useQuery({
    queryKey: ["address", "default"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("addresses").select("*")
        .order("is_default", { ascending: false }).order("created_at", { ascending: false }).limit(1);
      if (error) throw error;
      return (data?.[0] as Address | undefined) ?? null;
    },
  });
}

/** Simpan alamat utama: ubah bila sudah ada (id), tambah bila belum. */
export function useSaveAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: AddressInput & { id?: string }) => {
      const row = { ...input, district: input.district || null, province: input.province || null, postal_code: input.postal_code || null, is_default: true };
      const { error } = id
        ? await supabase.from("addresses").update(row).eq("id", id)
        : await supabase.from("addresses").insert(row);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["address"] }),
  });
}

export interface OrderCosts { furniture: number; shipping: number; total: number; dp: number; remaining: number }

export function useOrderCosts(orderId: string) {
  return useQuery({
    queryKey: ["order-costs", orderId],
    queryFn: async (): Promise<OrderCosts> => {
      const { data, error } = await supabase.rpc("order_costs", { p_order_id: orderId });
      if (error) throw error;
      const r = (data as Record<string, number>[])[0]!;
      return {
        furniture: Number(r.furniture), shipping: Number(r.shipping), total: Number(r.total),
        dp: Number(r.dp), remaining: Number(r.remaining),
      };
    },
  });
}

/** Bayar DP — SIMULASI (tanpa payment gateway). */
export function usePayDp(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ addressId, method }: { addressId: string; method: PaymentMethod }) => {
      const { error } = await supabase.rpc("pay_dp", { p_order_id: orderId, p_address_id: addressId, p_method: method });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["order", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["order-costs", orderId] });
    },
  });
}
