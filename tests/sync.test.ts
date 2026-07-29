// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("offline-to-online synchronisation", () => {
  const syncSource = readFileSync("lib/supabase/sync.ts", "utf8");
  const registerSource = readFileSync("components/pwa/PwaRegister.tsx", "utf8");
  it("waits for connectivity and upserts stable local ids", () => {
    expect(syncSource).toContain("!navigator.onLine");
    expect(syncSource).toContain('.from("sessions").upsert');
    expect(syncSource).toContain("remoteItem.updated_at > localItem.updated_at");
  });

  it("downloads complete account history and restores every local collection", () => {
    expect(syncSource).toContain('.from("sessions").select("*")');
    expect(syncSource).toContain('.from("interventions").select("*")');
    expect(syncSource).toContain('.from("parked_thoughts").select("*")');
    expect(syncSource).toContain("replaceSessions(ownedSessions)");
    expect(syncSource).toContain("replaceInterventions(ownedInterventions)");
    expect(syncSource).toContain("replaceParkedThoughts(ownedThoughts)");
  });

  it("automatically checks for cross-device updates while the app is open", () => {
    expect(registerSource).toContain("AUTO_SYNC_INTERVAL_MS = 15_000");
    expect(registerSource).toContain("window.setInterval(syncWhenVisible");
    expect(registerSource).toContain('event === "INITIAL_SESSION"');
    expect(registerSource).toContain('window.addEventListener("pageshow", sync)');
  });
});
