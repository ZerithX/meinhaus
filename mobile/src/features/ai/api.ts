import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { AiDesign } from "@/types/domain";

/** Kirim deskripsi bebas → parameter desain dari Edge Function `ai-design`. */
export function useAiDesign() {
  return useMutation({
    mutationFn: async (prompt: string) => {
      const { data, error } = await supabase.functions.invoke<AiDesign>("ai-design", { body: { prompt } });
      if (error) throw error;
      if (!data) throw new Error("Respon AI kosong");
      return data;
    },
  });
}
