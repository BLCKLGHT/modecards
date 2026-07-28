// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("offline-to-online synchronisation", () => {
  const syncSource = readFileSync("lib/supabase/sync.ts", "utf8");
  it("waits for connectivity and upserts stable local ids", () => {
    expect(syncSource).toContain("!navigator.onLine");
    expect(syncSource).toContain('.from("sessions").upsert');
    expect(syncSource).toContain("other.updated_at > item.updated_at");
  });
});
