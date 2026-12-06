import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Material, Product } from "@/types/domain";

const PRODUCT_FIELDS = `
  id, artisan_id, name, category, description, base_price,
  default_width_cm, default_height_cm, default_depth_cm,
  min_width_cm, max_width_cm, min_height_cm, max_height_cm, min_depth_cm, max_depth_cm,
  model_glb_path, model_usdz_path, thumbnail_path, wood_legality, highlights,
  artisans ( workshop_name, city )`;

const MATERIAL_FIELDS = "id, name, category, price_per_m2, color_hex, texture_path, description, is_solid, tags";

type Row = Product & { product_materials: { materials: Material | null }[] };

/** Material diurutkan dari termahal → default = material utama (mis. Jati Solid). */
function withMaterials({ product_materials, ...rest }: Row): Product {
  const materials = product_materials
    .map((pm) => pm.materials)
    .filter((m): m is Material => !!m)
    .sort((a, b) => Number(b.price_per_m2) - Number(a.price_per_m2));
  return { ...rest, base_price: Number(rest.base_price), materials };
}

export function useProducts(category?: string) {
  return useQuery({
    queryKey: ["products", category ?? "all"],
    queryFn: async () => {
      let q = supabase
        .from("products")
        .select(`${PRODUCT_FIELDS}, product_materials ( materials ( ${MATERIAL_FIELDS} ) )`)
        .order("created_at");
      if (category) q = q.eq("category", category);
      const { data, error } = await q;
      if (error) throw error;
      return (data as unknown as Row[]).map(withMaterials);
    },
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(`${PRODUCT_FIELDS}, product_materials ( materials ( ${MATERIAL_FIELDS} ) )`)
        .eq("id", id)
        .single();
      if (error) throw error;
      return withMaterials(data as unknown as Row);
    },
  });
}

export function useMaterials() {
  return useQuery({
    queryKey: ["materials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials")
        .select(MATERIAL_FIELDS)
        .eq("is_active", true)
        .order("price_per_m2", { ascending: false });
      if (error) throw error;
      return (data as Material[]).map((m) => ({ ...m, price_per_m2: Number(m.price_per_m2) }));
    },
  });
}
