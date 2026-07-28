"use client";

import { getSupabaseClient } from "./client";
import { listInterventions, listParkedThoughts, listSessions, replaceSessions } from "@/lib/storage/local";
import type { Session } from "@/types";

let syncing = false;

export async function syncLocalData() {
  if (syncing || typeof navigator === "undefined" || !navigator.onLine) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;
  syncing = true;
  try {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return;
    await supabase.from("profiles").upsert({
      id: user.id,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      display_name: user.user_metadata?.display_name ?? null,
    }, { onConflict: "id" });

    const local = listSessions();
    const ids = local.map((item) => item.id);
    const { data: remote } = ids.length
      ? await supabase.from("sessions").select("*").in("id", ids)
      : { data: [] as Session[] };
    const remoteMap = new Map((remote ?? []).map((item) => [item.id, item as Session]));
    const merged = local.map((item) => {
      const other = remoteMap.get(item.id);
      return other && other.updated_at > item.updated_at ? other : item;
    });
    replaceSessions(merged);
    if (merged.length) await supabase.from("sessions").upsert(merged.map((item) => ({ ...item, user_id: user.id })));
    const interventions = listInterventions();
    if (interventions.length) await supabase.from("interventions").upsert(interventions.map((item) => ({ ...item, user_id: user.id })));
    const thoughts = listParkedThoughts();
    if (thoughts.length) await supabase.from("parked_thoughts").upsert(thoughts.map((item) => ({ ...item, user_id: user.id })));
  } finally {
    syncing = false;
  }
}
