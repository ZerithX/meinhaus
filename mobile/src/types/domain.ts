// Tipe domain manual untuk MVP.
// Setelah Supabase siap, generate tipe lengkap:
//   npx supabase gen types typescript --project-id <id> > src/types/database.ts
// lalu ganti createClient(...) menjadi createClient<Database>(...).

export type OrderStatus =
  | "submitted" | "quoted" | "accepted" | "in_production" | "finishing"
  | "shipped" | "completed" | "rejected" | "cancelled";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  submitted: "Menunggu pengrajin",
  quoted: "Harga final diberikan",
  accepted: "Disetujui",
  in_production: "Sedang diproduksi",
  finishing: "Finishing",
  shipped: "Dikirim",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

export interface Material {
  id: string;
  name: string;
  category: string;
  price_per_m2: number;
  color_hex: string | null;
  texture_path: string | null;
  description?: string | null;
  is_solid?: boolean | null;
  tags?: string[];
}

export type RejectionReason = "harga" | "tenggat" | "spesifikasi" | "lainnya";
export const REJECTION_LABEL: Record<RejectionReason, string> = {
  harga: "Harga terlalu tinggi",
  tenggat: "Tenggat terlalu lama",
  spesifikasi: "Ingin ubah spesifikasi",
  lainnya: "Lainnya",
};

export type WoodLegality = "svlk" | "deklarasi_mandiri";
export const WOOD_LEGALITY_LABEL: Record<WoodLegality, string> = {
  svlk: "Kayu legal · SVLK",
  deklarasi_mandiri: "Kayu legal · Deklarasi Mandiri",
};

export interface Product {
  id: string;
  artisan_id: string;
  name: string;
  category: string;
  description: string | null;
  base_price: number;
  default_width_cm: number; default_height_cm: number; default_depth_cm: number;
  min_width_cm: number; max_width_cm: number;
  min_height_cm: number; max_height_cm: number;
  min_depth_cm: number; max_depth_cm: number;
  model_glb_path: string | null;
  model_usdz_path: string | null;
  thumbnail_path: string | null;
  wood_legality?: WoodLegality | null;
  highlights?: string[];
  artisans?: { workshop_name: string; city: string | null } | null;
  materials?: Material[];
}

export interface Dimensions { width_cm: number; height_cm: number; depth_cm: number }

export interface Order extends Dimensions {
  id: string;
  consumer_id: string;
  artisan_id: string;
  product_id: string;
  material_id: string;
  notes: string | null;
  estimated_price: number;
  final_price: number | null;
  status: OrderStatus;
  created_at: string;
  due_date?: string | null;
  quote_note?: string | null;
  quote_expires_at?: string | null;
  dp_percent?: number;
  rejection_reason?: RejectionReason | null;
  rejection_note?: string | null;
  shipping_fee?: number | null;
  shipping_address?: { recipient_name: string; phone: string; street: string; district?: string | null; city: string; province?: string | null; postal_code?: string | null } | null;
  payment_method?: "qris" | "va" | "ewallet" | null;
  dp_amount?: number | null;
  dp_paid_at?: string | null;
  products?: { id?: string; name: string; category?: string; thumbnail_path?: string | null; lead_time_days?: number } | null;
  materials?: { name: string } | null;
  artisans?: { workshop_name: string } | null;
}

export interface OrderEvent {
  id: number;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  photo_path: string | null;
  created_at: string;
}

export interface Message {
  id: number;
  order_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface AiDesign extends Dimensions {
  product_id: string;
  material_id: string;
  rationale: string;
}
