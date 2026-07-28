"use client";

import { getSupabaseClient } from "./client";
import {
  listInterventions,
  listParkedThoughts,
  listSessions,
  replaceInterventions,
  replaceParkedThoughts,
  replaceSessions,
} from "@/lib/storage/local";
import type { Intervention, ParkedThought, Session } from "@/types";

let activeSync: Promise<void> | null = null;
let syncRequested = false;

const newestTimestamp = (item: ParkedThought) =>
  item.dismissed_at ?? item.reviewed_at ?? item.created_at;

function mergeById<T extends { id: string }>(
  local: T[],
  remote: T[],
  shouldUseRemote: (localItem: T, remoteItem: T) => boolean,
) {
  const merged = new Map(remote.map((item) => [item.id, item]));
  for (const item of local) {
    const other = merged.get(item.id);
    if (!other || !shouldUseRemote(item, other)) merged.set(item.id, item);
  }
  return Array.from(merged.values());
}

async function performSync() {
  if (typeof navigator === "undefined" || !navigator.onLine) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const user = auth.user;
  if (!user) return;

  const displayName =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.user_metadata?.display_name ??
    null;
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    display_name: displayName,
  }, { onConflict: "id" });
  if (profileError) throw profileError;

  const [
    { data: remoteSessions, error: sessionsError },
    { data: remoteInterventions, error: interventionsError },
    { data: remoteThoughts, error: thoughtsError },
  ] = await Promise.all([
    supabase.from("sessions").select("*"),
    supabase.from("interventions").select("*"),
    supabase.from("parked_thoughts").select("*"),
  ]);
  const readError = sessionsError ?? interventionsError ?? thoughtsError;
  if (readError) throw readError;

  const localSessions = listSessions().filter((item) => !item.user_id || item.user_id === user.id);
  const sessions = mergeById(
    localSessions,
    (remoteSessions ?? []) as Session[],
    (localItem, remoteItem) => remoteItem.updated_at > localItem.updated_at,
  );
  const sessionIds = new Set(sessions.map((item) => item.id));
  const localInterventions = listInterventions().filter(
    (item) => (!item.user_id || item.user_id === user.id) && sessionIds.has(item.session_id),
  );
  const interventions = mergeById(
    localInterventions,
    (remoteInterventions ?? []) as Intervention[],
    () => false,
  );
  const localThoughts = listParkedThoughts().filter(
    (item) => (!item.user_id || item.user_id === user.id) && sessionIds.has(item.session_id),
  );
  const thoughts = mergeById(
    localThoughts,
    (remoteThoughts ?? []) as ParkedThought[],
    (localItem, remoteItem) => newestTimestamp(remoteItem) > newestTimestamp(localItem),
  );

  const ownedSessions = sessions.map((item) => ({ ...item, user_id: user.id }));
  const ownedInterventions = interventions.map((item) => ({ ...item, user_id: user.id }));
  const ownedThoughts = thoughts.map((item) => ({ ...item, user_id: user.id }));

  if (ownedSessions.length) {
    const { error } = await supabase.from("sessions").upsert(ownedSessions);
    if (error) throw error;
  }
  if (ownedInterventions.length) {
    const { error } = await supabase.from("interventions").upsert(ownedInterventions);
    if (error) throw error;
  }
  if (ownedThoughts.length) {
    const { error } = await supabase.from("parked_thoughts").upsert(ownedThoughts);
    if (error) throw error;
  }

  replaceSessions(ownedSessions);
  replaceInterventions(ownedInterventions);
  replaceParkedThoughts(ownedThoughts);
}

export function syncLocalData() {
  syncRequested = true;
  if (activeSync) return activeSync;

  activeSync = (async () => {
    while (syncRequested) {
      syncRequested = false;
      await performSync();
    }
  })().finally(() => {
    activeSync = null;
  });
  return activeSync;
}
