import { productImage, type ProductImage } from "@/features/catalog/images";
import { useProducts } from "@/features/catalog/api";

export interface RecommendedProduct {
  id: string;
  name: string;
  category: string;
  base_price: number;
  materialName: string | null;
  image: ProductImage | null;
}

/** Rekomendasi Beranda: produk terbaru (nanti bisa diganti algoritma rekomendasi). */
export function useRecommendedProducts(limit = 6) {
  const query = useProducts();
  const data: RecommendedProduct[] | undefined = query.data
    ?.slice()
    .reverse()
    .slice(0, limit)
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      base_price: p.base_price,
      materialName: p.materials?.[0]?.name ?? null,
      image: productImage(p),
    }));
  return { ...query, data };
}
