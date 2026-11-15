// Draf pesanan yang sedang ditinjau di Ringkasan Pesanan.
// Disimpan di memori agar tetap ada saat pengguna mampir ke layar Masuk/Daftar (login konteks pesanan).
import * as Crypto from "expo-crypto";
import type { AiDesign, Dimensions } from "@/types/domain";

export interface OrderDraft extends Dimensions {
  productId: string;
  materialId: string;
  aiBrief?: AiDesign | null;
  notes?: string;
  /** idempotency key → kirim ulang tidak membuat pesanan ganda */
  requestId: string;
  /** true = pengguna menekan "Kirim" sebagai tamu; kirim otomatis setelah login/daftar */
  pendingSubmit?: boolean;
  /** true = akun dibuat di tengah alur pesanan (untuk toast "Akun dibuat · pesananmu sudah terkirim") */
  createdAccount?: boolean;
}

let current: OrderDraft | null = null;

export function startDraft(d: Omit<OrderDraft, "requestId">) {
  current = { ...d, requestId: Crypto.randomUUID() };
  return current;
}

export function getDraft() {
  return current;
}

export function updateDraft(patch: Partial<OrderDraft>) {
  if (current) current = { ...current, ...patch };
}

export function clearDraft() {
  current = null;
}

/** "ORD-3F2A1C" — nomor pesanan ringkas dari UUID. */
export function orderNumber(id: string) {
  return `ORD-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}
