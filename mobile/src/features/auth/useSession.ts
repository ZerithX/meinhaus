import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { queryClient } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";

/** Sesi login saat ini. `undefined` = masih memuat. */
let lastUserId: string | null | undefined;

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (lastUserId === undefined) lastUserId = data.session?.user.id ?? null;
      setSession(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      const nextUid = s?.user.id ?? null;
      // Ganti akun (logout / user berbeda) → buang cache milik user sebelumnya.
      if (event === "SIGNED_OUT" || (lastUserId !== undefined && lastUserId !== nextUid)) {
        queryClient.clear();
      }
      lastUserId = nextUid;
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return session;
}
