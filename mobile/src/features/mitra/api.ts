import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Order, OrderEvent, OrderStatus } from "@/types/domain";

const ARTISAN_ORDER_FIELDS = `
  *, products ( id, name, category, thumbnail_path, lead_time_days ),
  materials ( name ), artisans ( workshop_name )`;

export interface ArtisanDashboard {
  newCount: number;
  inProductionCount: number;
  finishingCount: number;
  awaitingDpCount: number;
  awaitingDpTotal: number;
  orders: Order[];
}

/** Pesanan milik pengrajin yang login. RLS "orders_select" membatasi ke auth.uid(). */
export function useArtisanOrders(enabled = true) {
  return useQuery({
    queryKey: ["artisan-orders"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(ARTISAN_ORDER_FIELDS)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Order[];
    },
  });
}

/** Ringkasan untuk Beranda Mitra (kartu "Perlu direspons" + dua kartu statistik). */
export function useArtisanDashboard(enabled = true) {
  return useQuery({
    queryKey: ["artisan-orders", "dashboard"],
    enabled,
    queryFn: async (): Promise<ArtisanDashboard> => {
      const { data, error } = await supabase
        .from("orders")
        .select(ARTISAN_ORDER_FIELDS)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const orders = data as Order[];
      const awaitingDp = orders.filter((o) => o.status === "accepted" && !o.dp_paid_at);
      return {
        newCount: orders.filter((o) => o.status === "submitted").length,
        inProductionCount: orders.filter((o) => o.status === "in_production").length,
        finishingCount: orders.filter((o) => o.status === "finishing").length,
        awaitingDpCount: awaitingDp.length,
        awaitingDpTotal: awaitingDp.reduce((sum, o) => sum + Number(o.final_price ?? o.estimated_price), 0),
        orders,
      };
    },
  });
}

export function useArtisanOrder(id: string) {
  return useQuery({
    queryKey: ["artisan-order", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(ARTISAN_ORDER_FIELDS)
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Order;
    },
  });
}

export function useArtisanOrderEvents(orderId: string) {
  return useQuery({
    queryKey: ["artisan-order-events", orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_events").select("*").eq("order_id", orderId).order("created_at");
      if (error) throw error;
      return data as OrderEvent[];
    },
  });
}

/** Pengrajin mengajukan harga + tenggat (RPC set_final_price) → status `quoted`. */
export function useSetFinalPrice(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { price: number; note?: string | null; dueDate?: string | null }) => {
      const { error } = await supabase.rpc("set_final_price", {
        p_order_id: orderId,
        p_price: input.price,
        p_note: input.note ?? null,
        p_due_date: input.dueDate ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["artisan-order", orderId] });
      qc.invalidateQueries({ queryKey: ["artisan-order-events", orderId] });
      qc.invalidateQueries({ queryKey: ["artisan-orders"] });
      qc.invalidateQueries({ queryKey: ["order", orderId] });
    },
  });
}

/** Pengrajin menerima pesanan pada harga sistem (RPC accept_order_at_estimate) → `accepted`. */
export function useAcceptOrder(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("accept_order_at_estimate", { p_order_id: orderId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["artisan-order", orderId] });
      qc.invalidateQueries({ queryKey: ["artisan-order-events", orderId] });
      qc.invalidateQueries({ queryKey: ["artisan-orders"] });
      qc.invalidateQueries({ queryKey: ["order", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/** Pengrajin mengubah status produksi (RPC set_order_status). */
export function useArtisanSetStatus(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ status, note, photoPath }: { status: OrderStatus; note?: string; photoPath?: string }) => {
      const { error } = await supabase.rpc("set_order_status", {
        p_order_id: orderId,
        p_status: status,
        p_note: note ?? null,
        p_photo_path: photoPath ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["artisan-order", orderId] });
      qc.invalidateQueries({ queryKey: ["artisan-order-events", orderId] });
      qc.invalidateQueries({ queryKey: ["artisan-orders"] });
      qc.invalidateQueries({ queryKey: ["order", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/** Pesan Supabase ke bahasa Indonesia untuk aksi mitra. */
export function artisanErrorText(message: string): string {
  if (/transition .* not allowed/.test(message)) return "Perubahan status ini tidak diizinkan pada tahap pesanan saat ini.";
  if (/DP belum dibayar/i.test(message)) return "Pembeli belum membayar DP, produksi belum bisa dimulai.";
  if (/dp/i.test(message) && /production/i.test(message)) return "Pembeli belum membayar DP, produksi belum bisa dimulai.";
  if (/forbidden/.test(message)) return "Kamu bukan pengrajin untuk pesanan ini.";
  if (/due date must be in the future/.test(message)) return "Tenggat harus setelah hari ini.";
  if (/invalid price/.test(message)) return "Harga belum valid.";
  if (/quote expired/.test(message)) return "Usulan harga sudah kedaluwarsa.";
  return "Gagal menyimpan. Coba lagi.";
}
