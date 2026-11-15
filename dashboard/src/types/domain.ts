// Sama dengan mobile/src/types/domain.ts — ganti dengan hasil `supabase gen types` nanti.
export type OrderStatus =
  | "submitted" | "quoted" | "accepted" | "in_production" | "finishing"
  | "shipped" | "completed" | "rejected" | "cancelled";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  submitted: "Pesanan baru",
  quoted: "Menunggu persetujuan konsumen",
  accepted: "Disetujui — siap produksi",
  in_production: "Produksi",
  finishing: "Finishing",
  shipped: "Dikirim",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

/** Langkah berikutnya yang boleh dilakukan PENGRAJIN (cermin aturan di set_order_status). */
export const ARTISAN_NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  accepted: { status: "in_production", label: "Mulai produksi" },
  in_production: { status: "finishing", label: "Masuk finishing" },
  finishing: { status: "shipped", label: "Tandai dikirim" },
};

export interface Order {
  id: string;
  consumer_id: string;
  artisan_id: string;
  width_cm: number; height_cm: number; depth_cm: number;
  notes: string | null;
  ai_brief: { rationale?: string } | null;
  estimated_price: number;
  final_price: number | null;
  status: OrderStatus;
  created_at: string;
  due_date: string | null;
  quote_note: string | null;
  rejection_reason: "harga" | "tenggat" | "spesifikasi" | "lainnya" | null;
  rejection_note: string | null;
  dp_paid_at: string | null;
  dp_amount: number | null;
  shipping_fee: number | null;
  payment_method: "qris" | "va" | "ewallet" | null;
  shipping_address: {
    recipient_name: string; phone: string; street: string; district?: string | null;
    city: string; province?: string | null; postal_code?: string | null;
  } | null;
  products: { name: string } | null;
  materials: { name: string } | null;
  profiles: { full_name: string | null; phone: string | null } | null;
}

export const REJECTION_LABEL = {
  harga: "Harga terlalu tinggi",
  tenggat: "Tenggat terlalu lama",
  spesifikasi: "Ingin ubah spesifikasi",
  lainnya: "Lainnya",
} as const;

export interface OrderEvent {
  id: number; status: OrderStatus; note: string | null; photo_path: string | null; created_at: string;
}

export interface Message { id: number; sender_id: string; body: string; created_at: string }
