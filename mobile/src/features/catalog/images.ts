import type { ImageSource } from "expo-image";
import { publicUrl } from "@/lib/supabase";

export interface ProductImage {
  source: ImageSource | number;
  /** foto dibalik horizontal (sesuai desain Figma) */
  flip?: boolean;
  /** true = foto produk (contain di kotak); false = ilustrasi pengganti */
  isPhoto: boolean;
}

/**
 * Foto produk demo yang dibundel di app (dari Figma), dipakai selama thumbnail
 * belum di-upload ke Storage. Key = id produk di supabase/seed.sql.
 */
const DEMO_PHOTOS: Record<string, { image: number; flip?: boolean }> = {
  "bbbbbbb1-0000-0000-0000-000000000004": { image: require("../../../assets/beranda/images/kursi-makan-aruna.png"), flip: true },
  "bbbbbbb1-0000-0000-0000-000000000005": { image: require("../../../assets/beranda/images/meja-samping-nara.png") },
};

/** Ilustrasi pengganti per kategori (Figma: kartu katalog tanpa foto). */
const CATEGORY_ILLUSTRATIONS: Record<string, { image: number; width: number; height: number }> = {
  meja: { image: require("../../../assets/katalog/ilustrasi-meja.svg"), width: 120, height: 90 },
  rak: { image: require("../../../assets/katalog/ilustrasi-rak.svg"), width: 90, height: 110 },
  lemari: { image: require("../../../assets/katalog/ilustrasi-rak.svg"), width: 90, height: 110 },
};

export function productImage(p: { id: string; thumbnail_path: string | null }): ProductImage | null {
  const remote = publicUrl("models", p.thumbnail_path);
  if (remote) return { source: { uri: remote }, isPhoto: true };
  const demo = DEMO_PHOTOS[p.id];
  if (demo) return { source: demo.image, flip: demo.flip, isPhoto: true };
  return null;
}

export function categoryIllustration(category: string) {
  return CATEGORY_ILLUSTRATIONS[category] ?? null;
}
