// Label, warna, progres, dan "tindakan berikutnya" sebuah pesanan untuk sisi pembeli.
import type { Href } from "expo-router";
import type { Order } from "@/types/domain";

export type Tone = "warning" | "info" | "success" | "danger" | "neutral";

export interface OrderPresentation {
  label: string;
  tone: Tone;
  /** 0–1 untuk bar progres */
  progress: number;
  /** pembeli perlu melakukan sesuatu */
  action?: { label: string; href: Href };
  group: "action" | "active" | "done" | "closed";
}

export const TONE_COLORS: Record<Tone, { bg: string; fg: string }> = {
  warning: { bg: "#FEF5ED", fg: "#7C4902" },
  info: { bg: "#F8EFE0", fg: "#4C4A37" },
  success: { bg: "#F2F9F2", fg: "#1D672F" },
  danger: { bg: "#FBE9EC", fg: "#9C1C3E" },
  neutral: { bg: "#EFEDE8", fg: "#5F5B49" },
};

export function presentOrder(o: Order): OrderPresentation {
  switch (o.status) {
    case "submitted":
      return { label: o.rejection_reason ? "Menunggu usulan baru" : "Menunggu harga", tone: "info", progress: 0.12, group: "active" };
    case "quoted":
      return { label: "Usulan harga masuk", tone: "warning", progress: 0.25, group: "action",
               action: { label: "Tinjau usulan", href: `/quote/${o.id}` } };
    case "accepted":
      return o.dp_paid_at
        ? { label: "Persiapan bahan", tone: "info", progress: 0.45, group: "active" }
        : { label: "Menunggu DP", tone: "warning", progress: 0.35, group: "action",
            action: { label: "Bayar DP", href: `/payment/${o.id}` } };
    case "in_production":
      return { label: "Potong & rakit", tone: "info", progress: 0.6, group: "active" };
    case "finishing":
      return { label: "Finishing", tone: "info", progress: 0.8, group: "active" };
    case "shipped":
      return { label: "Dalam pengiriman", tone: "warning", progress: 0.92, group: "action",
               action: { label: "Konfirmasi diterima", href: `/order/${o.id}` } };
    case "completed":
      return { label: "Selesai", tone: "success", progress: 1, group: "done" };
    case "rejected":
      return { label: "Ditolak pengrajin", tone: "danger", progress: 0, group: "closed" };
    case "cancelled":
      return { label: "Dibatalkan", tone: "neutral", progress: 0, group: "closed" };
  }
}
