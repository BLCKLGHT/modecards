"use client";

import { useEffect } from "react";
import { syncLocalData } from "@/lib/supabase/sync";
import { getSupabaseClient } from "@/lib/supabase/client";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const sync = () => void syncLocalData().catch(() => undefined);
    const syncWhenVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener("online", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", syncWhenVisible);

    const supabase = getSupabaseClient();
    const { data: authListener } = supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        window.setTimeout(sync, 0);
      }
    }) ?? { data: { subscription: null } };

    sync();
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", syncWhenVisible);
      authListener.subscription?.unsubscribe();
    };
  }, []);
  return null;
}
