import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, retry: 2 },
    // Mutasi TIDAK di-retry otomatis (hindari order ganda; place_order juga idempotent).
    mutations: { retry: 0 },
  },
});
