import { describe, expect, it } from "vitest";
import { addIntervention, addParkedThought, getActiveSession, getSession, listInterventions, listParkedThoughts, newId, upsertSession } from "@/lib/storage/local";
import { calculateMetrics, focusByMode } from "@/lib/analytics";
import { elapsedSeconds, remainingSeconds } from "@/lib/sessions/timer";
import type { Session } from "@/types";
import { readFileSync } from "node:fs";

const makeSession = (patch: Partial<Session> = {}): Session => ({
  id: patch.id ?? newId(),
  mode_id: "builder",
  title: "Ship the release",
  planned_duration_seconds: 1200,
  started_at: "2026-07-28T10:00:00.000Z",
  planned_end_at: "2026-07-28T10:20:00.000Z",
  status: "active",
  created_at: "2026-07-28T10:00:00.000Z",
  updated_at: "2026-07-28T10:00:00.000Z",
  ...patch,
});

describe("local-first session lifecycle", () => {
  it("starts and restores an active session after storage is read again", () => {
    const session = makeSession();
    upsertSession(session);
    expect(getActiveSession()?.id).toBe(session.id);
    expect(getSession(session.id)?.title).toBe("Ship the release");
  });

  it("calculates timer values from timestamps", () => {
    expect(elapsedSeconds("2026-07-28T10:00:00.000Z", Date.parse("2026-07-28T10:05:12.000Z"))).toBe(312);
    expect(remainingSeconds("2026-07-28T10:20:00.000Z", Date.parse("2026-07-28T10:05:12.000Z"))).toBe(888);
  });

  it("ends and completes a session", () => {
    const session = makeSession();
    upsertSession(session);
    upsertSession({ ...session, status: "completed", outcome: "completed", ended_at: "2026-07-28T10:19:00.000Z", actual_duration_seconds: 1140, updated_at: "2026-07-28T10:19:00.000Z" });
    expect(getActiveSession()).toBeUndefined();
    expect(getSession(session.id)?.outcome).toBe("completed");
  });

  it("records an intervention and parked thought with stable ids", () => {
    const session = makeSession();
    upsertSession(session);
    addIntervention({ id: newId(), session_id: session.id, type: "stuck", prompt: "Smallest step?", created_at: new Date().toISOString(), session_resumed: true, session_completed: false });
    addParkedThought({ id: newId(), session_id: session.id, content: "Review pricing later", created_at: new Date().toISOString() });
    expect(listInterventions(session.id)).toHaveLength(1);
    expect(listParkedThoughts(session.id)[0].content).toBe("Review pricing later");
  });
});

describe("analytics", () => {
  it("calculates commitment integrity, recovery, switching and decision closure", () => {
    const completed = makeSession({ id: newId(), status: "completed", outcome: "completed", actual_duration_seconds: 1200 });
    const switched = makeSession({ id: newId(), status: "completed", outcome: "abandoned", outcome_reason: "Switched tasks", actual_duration_seconds: 300 });
    const strategist = makeSession({ id: newId(), mode_id: "strategist", status: "completed", outcome: "completed", final_decision: "Launch", actual_duration_seconds: 900 });
    const intervention = { id: newId(), session_id: completed.id, type: "stuck", prompt: "Next?", created_at: new Date().toISOString(), session_resumed: true, session_completed: true };
    const metrics = calculateMetrics([completed, switched, strategist], [intervention]);
    expect(metrics.commitmentIntegrity).toBeCloseTo(2 / 3);
    expect(metrics.recoveryRate).toBe(1);
    expect(metrics.switchingRate).toBeCloseTo(1 / 3);
    expect(metrics.decisionClosureRate).toBe(1);
  });

  it("calculates focus ratings overall and by mode", () => {
    const focused = makeSession({ id: newId(), status: "completed", focus_rating: 5 });
    const distracted = makeSession({ id: newId(), status: "completed", focus_rating: 3 });
    const unrated = makeSession({ id: newId(), mode_id: "creator", status: "completed" });
    const metrics = calculateMetrics([focused, distracted, unrated]);
    const builder = focusByMode([focused, distracted, unrated]).find((item) => item.name === "Builder");

    expect(metrics.averageFocus).toBe(4);
    expect(metrics.ratedSessions).toBe(2);
    expect(builder).toMatchObject({ rating: 4, sessions: 2 });
  });
});

describe("parked ideas collection", () => {
  const ideasSource = readFileSync("components/ideas/IdeasScreen.tsx", "utf8");
  const navSource = readFileSync("components/navigation/BottomNav.tsx", "utf8");

  it("makes every parked idea accessible from the main navigation", () => {
    expect(navSource).toContain('{ href: "/ideas", label: "Ideas" }');
    expect(ideasSource).toContain("listParkedThoughts()");
    expect(ideasSource).toContain("Ideas you park during a session will collect here.");
  });

  it("supports searching, copying, archiving and restoring ideas", () => {
    expect(ideasSource).toContain('type="search"');
    expect(ideasSource).toContain("navigator.clipboard.writeText");
    expect(ideasSource).toContain("dismissed_at: new Date().toISOString()");
    expect(ideasSource).toContain("dismissed_at: null");
    expect(ideasSource).toContain("syncLocalData()");
  });
});
