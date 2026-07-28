"use client";

import type { Intervention, ParkedThought, Session } from "@/types";

const KEYS = {
  sessions: "mode-cards:sessions:v1",
  interventions: "mode-cards:interventions:v1",
  thoughts: "mode-cards:thoughts:v1",
  onboarding: "mode-cards:onboarding:v1",
};

const eventName = "mode-cards:changed";
const canUseStorage = () => typeof window !== "undefined" && typeof localStorage !== "undefined";
const parse = <T,>(key: string): T[] => {
  if (!canUseStorage()) return [];
  try { return JSON.parse(localStorage.getItem(key) || "[]") as T[]; } catch { return []; }
};
const write = <T,>(key: string, value: T[]) => {
  if (!canUseStorage()) return;
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(eventName));
};

export const newId = () => crypto.randomUUID();
export const listSessions = () => parse<Session>(KEYS.sessions).sort((a, b) => b.started_at.localeCompare(a.started_at));
export const getSession = (id: string) => listSessions().find((session) => session.id === id);
export const getActiveSession = () => listSessions().find((session) => session.status === "active");
export const upsertSession = (session: Session) => {
  const all = listSessions().filter((item) => item.id !== session.id);
  write(KEYS.sessions, [session, ...all]);
  return session;
};
export const replaceSessions = (sessions: Session[]) => write(KEYS.sessions, sessions);

export const listInterventions = (sessionId?: string) => {
  const items = parse<Intervention>(KEYS.interventions);
  return sessionId ? items.filter((item) => item.session_id === sessionId) : items;
};
export const addIntervention = (intervention: Intervention) => write(KEYS.interventions, [intervention, ...parse<Intervention>(KEYS.interventions)]);
export const updateInterventions = (update: (item: Intervention) => Intervention) => write(KEYS.interventions, parse<Intervention>(KEYS.interventions).map(update));
export const replaceInterventions = (interventions: Intervention[]) => write(KEYS.interventions, interventions);

export const listParkedThoughts = (sessionId?: string) => {
  const items = parse<ParkedThought>(KEYS.thoughts);
  return sessionId ? items.filter((item) => item.session_id === sessionId) : items;
};
export const addParkedThought = (thought: ParkedThought) => write(KEYS.thoughts, [thought, ...parse<ParkedThought>(KEYS.thoughts)]);
export const updateParkedThought = (id: string, patch: Partial<ParkedThought>) =>
  write(KEYS.thoughts, parse<ParkedThought>(KEYS.thoughts).map((item) => item.id === id ? { ...item, ...patch } : item));
export const replaceParkedThoughts = (thoughts: ParkedThought[]) => write(KEYS.thoughts, thoughts);

export const hasCompletedOnboarding = () => canUseStorage() && localStorage.getItem(KEYS.onboarding) === "done";
export const completeOnboarding = () => { if (canUseStorage()) localStorage.setItem(KEYS.onboarding, "done"); };
export const subscribeToStore = (callback: () => void) => {
  if (!canUseStorage()) return () => {};
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", callback);
  };
};
