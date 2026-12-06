import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { AiDesign, Dimensions, Message, Order, OrderEvent, OrderStatus, RejectionReason } from "@/types/domain";

export interface PlaceOrderInput extends Dimensions {
  productId: string;
  materialId: string;
  notes?: string;
  aiBrief?: AiDesign | null;
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: PlaceOrderInput & { requestId?: string }) => {
      const { data, error } = await supabase.rpc("place_order", {
        p_client_request_id: input.requestId ?? Crypto.randomUUID(),
        p_product_id: input.productId,
        p_material_id: input.materialId,
        p_width_cm: input.width_cm,
        p_height_cm: input.height_cm,
        p_depth_cm: input.depth_cm,
        p_notes: input.notes ?? null,
        p_ai_brief: input.aiBrief ?? null,
      });
      if (error) throw error;
      return data as string; // order id
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: ["orders"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, products ( id, name, category, thumbnail_path, lead_time_days ), materials ( name ), artisans ( workshop_name )")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Order[];
    },
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, products ( id, name, category, thumbnail_path, lead_time_days ), materials ( name ), artisans ( workshop_name )")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Order;
    },
  });
}

/** Ambil data awal + dengarkan INSERT baru via Realtime, lalu refresh cache. */
function useRealtimeList<T>(table: "order_events" | "messages", orderId: string, extraKeys: string[][] = []) {
  const qc = useQueryClient();
  const key = [table, orderId];

  useEffect(() => {
    const channel = supabase
      .channel(`${table}:${orderId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table, filter: `order_id=eq.${orderId}` },
        () => {
          qc.invalidateQueries({ queryKey: key });
          extraKeys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, orderId]);

  return useQuery({
    queryKey: key,
    staleTime: Infinity, // diperbarui oleh realtime
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("*").eq("order_id", orderId).order("created_at");
      if (error) throw error;
      return data as T[];
    },
  });
}

export const useOrderEvents = (orderId: string) =>
  useRealtimeList<OrderEvent>("order_events", orderId, [["order", orderId], ["orders"]]);

/** Ambil signed URL sementara untuk foto progres pesanan (bucket privat `order-photos`). */
export function useOrderPhotoUrls(paths: string[]) {
  const key = paths.slice().sort().join("|");
  return useQuery({
    queryKey: ["order-photo-urls", key],
    enabled: paths.length > 0,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("order-photos").createSignedUrls(paths, 3600);
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
      }
      return map;
    },
  });
}

export const useMessages = (orderId: string) => useRealtimeList<Message>("messages", orderId);

export function useSendMessage(orderId: string) {
  return useMutation({
    mutationFn: async (body: string) => {
      const { error } = await supabase.from("messages").insert({ order_id: orderId, body });
      if (error) throw error;
    },
  });
}

/** Aksi konsumen: accepted (setuju harga), cancelled, completed (barang diterima). */
export function useSetOrderStatus(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ status, note }: { status: OrderStatus; note?: string }) => {
      const { error } = await supabase.rpc("set_order_status", {
        p_order_id: orderId, p_status: status, p_note: note ?? null, p_photo_path: null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["order", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/** Pembeli menolak usulan harga & tenggat (RPC reject_quote) → kembali ke pengrajin. */
export function useRejectQuote(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ reason, note }: { reason: RejectionReason; note?: string }) => {
      const { error } = await supabase.rpc("reject_quote", { p_order_id: orderId, p_reason: reason, p_note: note ?? null });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["order", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}
