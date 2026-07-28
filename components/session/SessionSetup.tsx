"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Mode, Session } from "@/types";
import { newId, upsertSession } from "@/lib/storage/local";
import { syncLocalData } from "@/lib/supabase/sync";

type SetupCopy = { title: string; titleLabel: string; secondLabel?: string; secondKey?: "completion" | "constraint" | "decision" | "intention"; thirdLabel?: string };

const copy: Record<Mode["id"], SetupCopy> = {
  builder: { title: "Define the block.", titleLabel: "What are you building or completing?", secondLabel: "What does finished for this block mean?", secondKey: "completion", thirdLabel: "What is the smallest next physical action?" },
  creator: { title: "Make room to play.", titleLabel: "What are you playing with?", secondLabel: "Optional loose constraint", secondKey: "constraint" },
  strategist: { title: "Name the decision.", titleLabel: "What exact question are you deciding?", secondLabel: "What decision must exist when time ends?", secondKey: "decision" },
  papa: { title: "Be here.", titleLabel: "Who are you being present with?", secondLabel: "Optional intention", secondKey: "intention" },
  sassy: { title: "Bring the energy.", titleLabel: "Where are you bringing energy?", secondLabel: "Optional intention", secondKey: "intention" },
};

export function SessionSetup({ mode }: { mode: Mode }) {
  const router = useRouter();
  const labels = copy[mode.id];
  const defaultDuration = mode.id === "strategist" ? 15 : mode.suggestedDurations[0];
  const [duration, setDuration] = useState<number | "open" | "custom">(defaultDuration);
  const [customDuration, setCustomDuration] = useState("");
  const [title, setTitle] = useState("");
  const [second, setSecond] = useState("");
  const [third, setThird] = useState("");
  const chosenMinutes = duration === "custom" ? Number(customDuration) : duration === "open" ? null : duration;
  const warning = mode.id === "strategist" && chosenMinutes !== null && chosenMinutes > 30;
  const valid = title.trim() && (mode.id !== "builder" || second.trim()) && (mode.id !== "strategist" || title.trim()) && (duration !== "custom" || (Number(customDuration) > 0 && Number(customDuration) <= 480));
  const buttonLabel = useMemo(() => `ENTER ${mode.name.toUpperCase()}`, [mode.name]);

  const start = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const now = new Date();
    const plannedSeconds = chosenMinutes === null ? null : chosenMinutes * 60;
    const session: Session = {
      id: newId(),
      mode_id: mode.id,
      title: title.trim(),
      completion_definition: mode.id === "builder" ? second.trim() : null,
      smallest_next_action: mode.id === "builder" ? third.trim() || null : null,
      intention: ["creator", "papa", "sassy"].includes(mode.id) ? second.trim() || null : null,
      decision_question: mode.id === "strategist" ? title.trim() : null,
      required_decision: mode.id === "strategist" ? second.trim() || null : null,
      planned_duration_seconds: plannedSeconds,
      started_at: now.toISOString(),
      planned_end_at: plannedSeconds ? new Date(now.getTime() + plannedSeconds * 1000).toISOString() : null,
      status: "active",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };
    upsertSession(session);
    void syncLocalData();
    router.replace(`/session/${session.id}`);
  };

  return (
    <main className="app-page setup-page">
      <Link href="/" className="back-link">← Today</Link>
      <header>
        <span className="mode-line" style={{ background: mode.colour }} aria-hidden="true" />
        <p className="eyebrow">{mode.name}</p>
        <h1 className="page-title">{labels.title}</h1>
        <p className="lede">{mode.purpose}</p>
      </header>
      <form onSubmit={start}>
        <div className="field">
          <label htmlFor="session-title">{labels.titleLabel}</label>
          <input id="session-title" autoFocus maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} required />
        </div>
        {labels.secondLabel && (
          <div className="field">
            <label htmlFor="session-second">{labels.secondLabel}</label>
            <input id="session-second" maxLength={200} value={second} onChange={(event) => setSecond(event.target.value)} required={mode.id === "builder"} />
          </div>
        )}
        {labels.thirdLabel && (
          <div className="field">
            <label htmlFor="session-third">{labels.thirdLabel}</label>
            <input id="session-third" maxLength={180} value={third} onChange={(event) => setThird(event.target.value)} />
          </div>
        )}
        <fieldset>
          <legend>Duration</legend>
          <div className="chip-row">
            {mode.suggestedDurations.map((item) => (
              <button type="button" className="chip" aria-pressed={duration === item} onClick={() => setDuration(item)} key={item}>
                {item === "open" ? "Open-ended" : `${item} min`}
              </button>
            ))}
            <button type="button" className="chip" aria-pressed={duration === "custom"} onClick={() => setDuration("custom")}>Custom</button>
          </div>
          {duration === "custom" && (
            <div className="custom-duration">
              <label htmlFor="custom-duration">Minutes</label>
              <input id="custom-duration" inputMode="numeric" min="1" max="480" type="number" value={customDuration} onChange={(event) => setCustomDuration(event.target.value)} />
            </div>
          )}
          {warning && <p className="warning">Strategist Mode works best when it ends quickly. You’re choosing more than 30 minutes.</p>}
        </fieldset>
        <div className="commitment">
          <p>For this block, this is the job.</p>
          <strong>{mode.coreCommand}</strong>
        </div>
        <button className="primary-button enter-button" disabled={!valid}>{buttonLabel}</button>
      </form>
      <style jsx>{`
        .back-link { display: inline-grid; place-items: center; min-height: 44px; color: var(--muted); font-weight: 680; }
        header { margin-top: 24px; }
        .mode-line { display: block; width: 56px; height: 7px; margin-bottom: 20px; border-radius: 999px; }
        form { display: grid; gap: 24px; margin-top: 34px; }
        fieldset { display: grid; gap: 12px; margin: 0; padding: 0; border: 0; }
        legend { margin-bottom: 10px; font-weight: 700; font-size: .9rem; }
        .custom-duration { display: grid; grid-template-columns: auto 100px; align-items: center; justify-content: start; gap: 12px; margin-top: 4px; color: var(--muted); }
        .custom-duration input { min-height: 46px; width: 100px; padding: 0 10px; border: 1px solid var(--border); border-radius: 12px; background: white; }
        .warning { margin: 2px 0 0; padding: 12px 14px; border-left: 4px solid ${mode.colour}; background: white; color: var(--muted); line-height: 1.45; }
        .commitment { padding: 20px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
        .commitment p { margin: 0 0 10px; color: var(--muted); }
        .commitment strong { font-size: 1.05rem; }
        .enter-button { width: 100%; min-height: 58px; }
      `}</style>
    </main>
  );
}
