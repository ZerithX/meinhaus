import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { showToast } from "@/components/Toast";

const KEY = "meinhaus_favorites_v1";

async function readIds(): Promise<string[]> {
  try {
    const raw = Platform.OS === "web"
      ? globalThis.localStorage?.getItem(KEY) ?? null
      : await SecureStore.getItemAsync(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

async function writeIds(ids: string[]): Promise<void> {
  const raw = JSON.stringify(ids);
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(KEY, raw);
  } else {
    await SecureStore.setItemAsync(KEY, raw);
  }
}

export function useFavorites() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["favorites"],
    queryFn: readIds,
    staleTime: Infinity,
  });

  const toggle = useMutation({
    mutationFn: async (productId: string) => {
      const current = await readIds();
      const exists = current.includes(productId);
      const next = exists ? current.filter((id) => id !== productId) : [productId, ...current];
      await writeIds(next);
      return { next, added: !exists };
    },
    onSuccess: ({ next, added }) => {
      qc.setQueryData(["favorites"], next);
      showToast(added ? "Disimpan ke favorit." : "Dihapus dari favorit.");
    },
  });

  const ids = query.data ?? [];
  return {
    ids,
    isLoading: query.isLoading,
    isFavorite: (productId: string) => ids.includes(productId),
    toggle: (productId: string) => toggle.mutate(productId),
  };
}
