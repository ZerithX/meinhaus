import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { queryClient } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";

/** Sesi login saat ini. `undefined` = masih memuat. */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // Ganti akun (login/logout/token user berbeda) → buang cache milik user sebelumnya.
      queryClient.clear();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return session;
}
