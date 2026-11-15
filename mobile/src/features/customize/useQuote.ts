import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Dimensions } from "@/types/domain";

function useDebounced<T>(value: T, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Estimasi harga dari SERVER (rpc quote_price). Klien tidak menghitung harga sendiri. */
export function useQuote(productId: string, materialId: string | undefined, dims: Dimensions) {
  const d = useDebounced(dims);
  return useQuery({
    queryKey: ["quote", productId, materialId, d.width_cm, d.height_cm, d.depth_cm],
    enabled: !!materialId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("quote_price", {
        p_product_id: productId,
        p_material_id: materialId,
        p_width_cm: d.width_cm,
        p_height_cm: d.height_cm,
        p_depth_cm: d.depth_cm,
      });
      if (error) throw error;
      return Number(data);
    },
  });
}
