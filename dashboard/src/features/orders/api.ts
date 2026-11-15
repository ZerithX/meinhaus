import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import type { Message, Order, OrderEvent, OrderStatus } from "../../types/domain";

const ORDER_SELECT = "*, products ( name ), materials ( name ), profiles!orders_consumer_id_fkey ( full_name, phone )";

/** Hook kecil: data + reload + realtime refresh. */
function useLive<T>(load: () => Promise<T>, channelKey: string, table: string, filter?: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    load().then(setData).catch((e: Error) => setError(e.message));
  }, [load]);

  useEffect(() => {
    reload();
    const ch = supabase
      .channel(channelKey)
      .on("postgres_changes", { event: "*", schema: "public", table, filter }, reload)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [reload, channelKey, table, filter]);

  return { data, error, reload };
}

export function useArtisanOrders() {
  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("orders").select(ORDER_SELECT)
      .eq("artisan_id", u.user!.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as unknown as Order[];
  }, []);
  return useLive(load, "artisan-orders", "orders");
}

export function useOrderDetail(id: string) {
  const loadOrder = useCallback(async () => {
    const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).single();
    if (error) throw error;
    return data as unknown as Order;
  }, [id]);
  const loadEvents = useCallback(async () => {
    const { data, error } = await supabase.from("order_events").select("*").eq("order_id", id).order("created_at");
    if (error) throw error;
    return data as OrderEvent[];
  }, [id]);
  const loadMessages = useCallback(async () => {
    const { data, error } = await supabase.from("messages").select("*").eq("order_id", id).order("created_at");
    if (error) throw error;
    return data as Message[];
  }, [id]);

  return {
    order: useLive(loadOrder, `order:${id}`, "orders", `id=eq.${id}`),
    events: useLive(loadEvents, `events:${id}`, "order_events", `order_id=eq.${id}`),
    messages: useLive(loadMessages, `messages:${id}`, "messages", `order_id=eq.${id}`),
  };
}

export async function setFinalPrice(orderId: string, price: number, note?: string, dueDate?: string) {
  const { error } = await supabase.rpc("set_final_price", {
    p_order_id: orderId, p_price: price, p_note: note ?? null, p_due_date: dueDate || null,
  });
  if (error) throw error;
}

export async function setStatus(orderId: string, status: OrderStatus, note?: string, photoPath?: string) {
  const { error } = await supabase.rpc("set_order_status", {
    p_order_id: orderId, p_status: status, p_note: note ?? null, p_photo_path: photoPath ?? null,
  });
  if (error) throw error;
}

/** Upload foto progres ke bucket privat order-photos/{orderId}/... */
export async function uploadProgressPhoto(orderId: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${orderId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("order-photos").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function signedPhotoUrl(path: string) {
  const { data, error } = await supabase.storage.from("order-photos").createSignedUrl(path, 60 * 10);
  if (error) throw error;
  return data.signedUrl;
}

export async function sendMessage(orderId: string, body: string) {
  const { error } = await supabase.from("messages").insert({ order_id: orderId, body });
  if (error) throw error;
}
