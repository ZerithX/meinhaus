import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { Message, Order, OrderStatus } from "@/types/domain";

/**
 * Percakapan mitra: satu baris per pesanan yang punya pesan, ditambah label/ikon status.
 * RLS `messages_select` membatasi ke peserta order, jadi query ini otomatis hanya
 * mengembalikan pesan milik pengrajin yang login.
 */
export interface ChatThread {
  orderId: string;
  productName: string;
  consumerName: string;
  status: OrderStatus;
  lastBody: string;
  lastAt: string;
}

export function useMitraChatThreads(enabled = true) {
  return useQuery({
    queryKey: ["mitra-chat-threads"],
    enabled,
    queryFn: async (): Promise<ChatThread[]> => {
      const { data: msgs, error } = await supabase
        .from("messages")
        .select("id, order_id, body, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!msgs?.length) return [];

      const latestByOrder = new Map<string, { body: string; created_at: string }>();
      for (const m of msgs) {
        if (!latestByOrder.has(m.order_id)) latestByOrder.set(m.order_id, m);
      }

      const orderIds = [...latestByOrder.keys()];
      const { data: orders, error: oErr } = await supabase
        .from("orders")
        .select("id, status, products ( name )")
        .in("id", orderIds);
      if (oErr) throw oErr;

      const thread = orderIds.flatMap((orderId) => {
        const last = latestByOrder.get(orderId)!;
        const order = (orders as unknown as { id: string; status: OrderStatus; products: { name: string } | null }[])
          .find((o) => o.id === orderId);
        if (!order) return [];
        return [{
          orderId,
          productName: order.products?.name ?? "Produk",
          consumerName: "Pembeli",
          status: order.status,
          lastBody: last.body,
          lastAt: last.created_at,
        }];
      });
      return thread.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
    },
  });
}

/** Ambil pesan satu order + dengarkan INSERT baru via Realtime. */
export function useOrderMessages(orderId: string) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!orderId) return;
    const channel = supabase
      .channel(`mitra-messages:${orderId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `order_id=eq.${orderId}` },
        () => qc.invalidateQueries({ queryKey: ["order-messages", orderId] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [orderId, qc]);

  return useQuery({
    queryKey: ["order-messages", orderId],
    enabled: !!orderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages").select("*").eq("order_id", orderId).order("created_at");
      if (error) throw error;
      return data as Message[];
    },
  });
}

export function useSendMitraMessage(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const { error } = await supabase.from("messages").insert({ order_id: orderId, body });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["order-messages", orderId] });
      qc.invalidateQueries({ queryKey: ["mitra-chat-threads"] });
    },
  });
}

export type { Order };
