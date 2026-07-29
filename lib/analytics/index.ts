import { MODES } from "@/lib/modes";
import type { Intervention, Session } from "@/types";

export type RangeKey = "today" | "week" | "month" | "year";

export function rangeStart(range: RangeKey, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (range === "week") start.setDate(start.getDate() - 6);
  if (range === "month") start.setDate(start.getDate() - 29);
  if (range === "year") start.setFullYear(start.getFullYear() - 1);
  return start;
}

export const isCompleted = (session: Session) => session.outcome === "completed";

export function sessionsInRange(sessions: Session[], range: RangeKey, now = new Date()) {
  const start = rangeStart(range, now).getTime();
  return sessions.filter((session) => new Date(session.started_at).getTime() >= start);
}

export function calculateMetrics(sessions: Session[], interventions: Intervention[] = []) {
  const completed = sessions.filter(isCompleted).length;
  const focusRatings = sessions.flatMap((session) =>
    typeof session.focus_rating === "number" ? [session.focus_rating] : [],
  );
  const withIntervention = sessions.filter((session) => interventions.some((item) => item.session_id === session.id));
  const recovered = withIntervention.filter(isCompleted).length;
  const strategist = sessions.filter((session) => session.mode_id === "strategist");
  const switched = sessions.filter((session) => session.outcome_reason === "Switched tasks").length;
  const planned = sessions.reduce((sum, session) => sum + (session.planned_duration_seconds ?? 0), 0);
  const actual = sessions.reduce((sum, session) => sum + (session.actual_duration_seconds ?? 0), 0);
  return {
    started: sessions.length,
    completed,
    completionRate: sessions.length ? completed / sessions.length : 0,
    commitmentIntegrity: sessions.length ? completed / sessions.length : 0,
    recoveryRate: withIntervention.length ? recovered / withIntervention.length : 0,
    switchingRate: sessions.length ? switched / sessions.length : 0,
    decisionClosureRate: strategist.length ? strategist.filter((session) => Boolean(session.final_decision)).length / strategist.length : 0,
    plannedSeconds: planned,
    actualSeconds: actual,
    averageSeconds: sessions.length ? actual / sessions.length : 0,
    abandoned: sessions.filter((session) => session.outcome === "abandoned").length,
    interventions: interventions.filter((item) => sessions.some((session) => session.id === item.session_id)).length,
    averageFocus: focusRatings.length
      ? focusRatings.reduce((sum, rating) => sum + rating, 0) / focusRatings.length
      : 0,
    ratedSessions: focusRatings.length,
  };
}

export function focusByMode(sessions: Session[]) {
  return MODES.map((mode) => {
    const ratings = sessions.flatMap((session) =>
      session.mode_id === mode.id && typeof session.focus_rating === "number"
        ? [session.focus_rating]
        : [],
    );
    return {
      name: mode.name.replace(" Mode", ""),
      colour: mode.colour,
      rating: ratings.length
        ? Number((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1))
        : 0,
      sessions: ratings.length,
    };
  });
}

export function modeUsage(sessions: Session[]) {
  return MODES.map((mode) => ({
    name: mode.name.replace(" Mode", ""),
    colour: mode.colour,
    sessions: sessions.filter((session) => session.mode_id === mode.id).length,
    completion: (() => {
      const items = sessions.filter((session) => session.mode_id === mode.id);
      return items.length ? Math.round(items.filter(isCompleted).length / items.length * 100) : 0;
    })(),
  }));
}

export function completionByDay(sessions: Session[]) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return days.map((day, index) => {
    const items = sessions.filter((session) => new Date(session.started_at).getDay() === index);
    return { day, rate: items.length ? Math.round(items.filter(isCompleted).length / items.length * 100) : 0, sessions: items.length };
  });
}

export function completionByHour(sessions: Session[]) {
  return Array.from({ length: 6 }, (_, index) => {
    const start = index * 4;
    const items = sessions.filter((session) => {
      const hour = new Date(session.started_at).getHours();
      return hour >= start && hour < start + 4;
    });
    return { hour: `${String(start).padStart(2, "0")}:00`, rate: items.length ? Math.round(items.filter(isCompleted).length / items.length * 100) : 0, sessions: items.length };
  });
}

export function integrityTrend(sessions: Session[]) {
  const grouped = new Map<string, Session[]>();
  [...sessions].sort((a, b) => a.started_at.localeCompare(b.started_at)).forEach((session) => {
    const date = new Date(session.started_at);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    grouped.set(key, [...(grouped.get(key) ?? []), session]);
  });
  return [...grouped.entries()].map(([month, items]) => ({
    month,
    rate: Math.round(items.filter(isCompleted).length / items.length * 100),
  }));
}
