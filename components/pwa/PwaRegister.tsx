"use client";

import { useEffect } from "react";
import { syncLocalData } from "@/lib/supabase/sync";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const sync = () => void syncLocalData();
    window.addEventListener("online", sync);
    sync();
    return () => window.removeEventListener("online", sync);
  }, []);
  return null;
}
