"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MODES } from "@/lib/modes";
import { calculateMetrics } from "@/lib/analytics";
import { getActiveSession, hasCompletedOnboarding, listSessions, subscribeToStore } from "@/lib/storage/local";
import type { Session } from "@/types";
import { BottomNav } from "@/components/navigation/BottomNav";
import { InstallGuide } from "@/components/pwa/InstallGuide";

export function TodayScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasCompletedOnboarding()) {
      router.replace("/onboarding");
      return;
    }
    const refresh = () => {
      const all = listSessions();
      setSessions(all);
      const active = getActiveSession();
      if (active) router.replace(`/session/${active.id}`);
      setReady(true);
    };
    refresh();
    return subscribeToStore(refresh);
  }, [router]);

  const today = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return sessions.filter((session) => new Date(session.started_at) >= start);
  }, [sessions]);
  const metrics = calculateMetrics(today);

  if (!ready) return <main className="app-page" aria-busy="true" />;

  return (
    <>
      <main className="app-page">
        <header className="today-header">
          <div>
            <p className="eyebrow">Mode Cards</p>
            <h1 className="page-title">What mode are you entering?</h1>
          </div>
          <Link href="/auth" className="account-link" aria-label="Sign in or sync">Sync</Link>
        </header>

        <section className="mode-grid" aria-label="Choose a mode">
          {MODES.map((mode) => (
            <Link className="mode-card surface" href={`/mode/${mode.id}`} key={mode.id}>
              <span className="mode-marker" style={{ backgroundColor: mode.colour }} aria-hidden="true" />
              <span className="mode-card-copy">
                <strong>{mode.name}</strong>
                <span>{mode.purpose}</span>
                <em>{mode.coreCommand}</em>
              </span>
              <span className="mode-arrow" aria-hidden="true">→</span>
            </Link>
          ))}
        </section>

        <section className="today-summary surface" aria-label="Today summary">
          <div><strong>{metrics.completed}</strong><span>Completed</span></div>
          <div><strong>{Math.round(metrics.actualSeconds / 60)}</strong><span>Minutes committed</span></div>
          <div><strong>{Math.round(metrics.completionRate * 100)}%</strong><span>Completion rate</span></div>
        </section>
        <InstallGuide />
      </main>
      <BottomNav />
      <style jsx>{`
        .today-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; }
        .account-link { min-width: 48px; min-height: 44px; display: grid; place-items: center; color: var(--muted); font-size: .82rem; font-weight: 700; }
        .mode-grid { display: grid; gap: 11px; margin-top: 34px; }
        .mode-card { position: relative; display: grid; grid-template-columns: 5px 1fr auto; gap: 16px; align-items: center; min-height: 132px; padding: 18px 18px 18px 16px; }
        .mode-card:hover { border-color: #c8c8c4; transform: translateY(-1px); }
        .mode-marker { align-self: stretch; width: 5px; border-radius: 8px; }
        .mode-card-copy { display: grid; gap: 7px; }
        .mode-card strong { font-size: 1.12rem; letter-spacing: .01em; text-transform: uppercase; }
        .mode-card-copy > span { color: var(--muted); font-size: .91rem; line-height: 1.35; max-width: 46ch; }
        .mode-card em { font-size: .76rem; font-style: normal; font-weight: 800; letter-spacing: .04em; }
        .mode-arrow { color: var(--muted); font-size: 1.2rem; }
        .today-summary { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 28px; padding: 18px 8px; }
        .today-summary div { display: grid; gap: 5px; padding: 0 10px; text-align: center; }
        .today-summary div + div { border-left: 1px solid var(--border); }
        .today-summary strong { font-size: 1.35rem; }
        .today-summary span { color: var(--muted); font-size: .72rem; line-height: 1.25; }
      `}</style>
    </>
  );
}
