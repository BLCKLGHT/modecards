// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Supabase row-level security expectations", () => {
  const sql = readFileSync("supabase/migrations/202607280001_initial_schema.sql", "utf8");
  it("enables RLS for every user-owned table", () => {
    for (const table of ["profiles", "sessions", "interventions", "parked_thoughts"]) {
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
  });
  it("binds every record policy to auth.uid()", () => {
    expect(sql.match(/auth\.uid\(\) = user_id/g)?.length).toBeGreaterThanOrEqual(8);
    expect(sql).toContain("auth.uid() = id");
  });
});
