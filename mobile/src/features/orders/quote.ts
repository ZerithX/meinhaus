// Perhitungan "sebelum → usulan" untuk Tinjau Usulan (Figma B4).
import type { Order } from "@/types/domain";

const DAY = 24 * 60 * 60 * 1000;

export const roundThousand = (n: number) => Math.round(n / 1000) * 1000;

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T00:00:00` : d) : d;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTimeShort(d: string | null | undefined) {
  if (!d) return "-";
  return new Date(d).toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

export interface QuoteComparison {
  priceBefore: number;
  priceAfter: number;
  diff: number;
  diffPercent: number;
  dueBefore: Date;
  dueAfter: Date | null;
  dueDiffDays: number | null;
  dpPercent: number;
  dpBefore: number;
  dpAfter: number;
  restBefore: number;
  restAfter: number;
}

export function compareQuote(o: Order): QuoteComparison {
  const priceBefore = Number(o.estimated_price);
  const priceAfter = Number(o.final_price ?? o.estimated_price);
  const dpPercent = o.dp_percent ?? 50;
  const dpBefore = roundThousand((priceBefore * dpPercent) / 100);
  const dpAfter = roundThousand((priceAfter * dpPercent) / 100);
  const dueBefore = new Date(new Date(o.created_at).getTime() + (o.products?.lead_time_days ?? 21) * DAY);
  const dueAfter = o.due_date ? new Date(`${o.due_date}T00:00:00`) : null;
  return {
    priceBefore, priceAfter,
    diff: priceAfter - priceBefore,
    diffPercent: priceBefore > 0 ? Math.round(((priceAfter - priceBefore) / priceBefore) * 100) : 0,
    dueBefore, dueAfter,
    dueDiffDays: dueAfter ? Math.round((dueAfter.getTime() - dueBefore.getTime()) / DAY) : null,
    dpPercent, dpBefore, dpAfter,
    restBefore: priceBefore - dpBefore,
    restAfter: priceAfter - dpAfter,
  };
}
