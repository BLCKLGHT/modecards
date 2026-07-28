"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getMode } from "@/lib/modes";
import { addIntervention, addParkedThought, getSession, newId, updateInterventions, upsertSession } from "@/lib/storage/local";
import { elapsedSeconds, formatDuration, remainingSeconds } from "@/lib/sessions/timer";
import { syncLocalData } from "@/lib/supabase/sync";
import type { Session, SessionOutcome } from "@/types";

const reasons = [
  "Completed as planned", "Task was larger than expected", "Got stuck and continued",
  "Switched tasks", "Started overthinking", "Interrupted externally", "Lost interest",
  "Chose to stop deliberately", "Other",
];
const initialClock = Date.now();

const interventionsByMode = {
  builder: {
    prompt: "What is the smallest physical next step?",
    actions: ["Do this next", "Start five-minute rescue", "Return to session"],
    acceptsResponse: true,
  },
  creator: {
    prompt: "Are you judging it, improving it or trying to make it matter?",
    actions: ["Make it looser", "Make it worse deliberately", "Continue for five minutes"],
    acceptsResponse: false,
  },
  strategist: {
    prompt: "Write the repeated thought once. What decision can you make with what you already know?",
    actions: ["Record direction", "Return to session"],
    acceptsResponse: true,
  },
  papa: {
    prompt: "Put the phone down. Engage physically. This is the job right now.",
    actions: ["Reconnect"],
    acceptsResponse: false,
  },
  sassy: {
    prompt: "Make it lighter.",
    actions: ["Exaggerate", "Joke", "Play", "Shift the tone"],
    acceptsResponse: false,
  },
};

export function ActiveSession({ id }: { id: string }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>();
  const [now, setNow] = useState(initialClock);
  const [sheet, setSheet] = useState<"stuck" | "park" | "end" | "complete" | null>(null);
  const [interventionResponse, setInterventionResponse] = useState("");
  const [parkedThought, setParkedThought] = useState("");
  const completionTriggered = useRef(false);

  useEffect(() => {
    const found = getSession(id);
    if (!found) {
      queueMicrotask(() => setSession(null));
      return;
    }
    if (found.status !== "active") {
      router.replace(`/history?session=${found.id}`);
      return;
    }
    queueMicrotask(() => setSession(found));
  }, [id, router]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!session?.planned_end_at || completionTriggered.current) return;
    if (remainingSeconds(session.planned_end_at, now) === 0) {
      completionTriggered.current = true;
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Mode Cards", { body: "Your session timer has finished." });
      }
    }
  }, [now, session]);

  useEffect(() => {
    if (!session?.planned_end_at || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      try { lock = await navigator.wakeLock.request("screen"); } catch { /* graceful fallback */ }
    };
    void acquire();
    const onVisibility = () => { if (document.visibilityState === "visible") void acquire(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      void lock?.release();
    };
  }, [session?.planned_end_at]);

  const mode = session ? getMode(session.mode_id) : undefined;
  const remaining = session?.planned_end_at ? remainingSeconds(session.planned_end_at, now) : null;
  const timerValue = remaining === null && session ? elapsedSeconds(session.started_at, now) : remaining ?? 0;
  const timerLabel = remaining === null ? "Elapsed" : "Remaining";

  const closeStuck = useCallback((action: string) => {
    if (!session || !mode) return;
    const intervention = {
      id: newId(),
      session_id: session.id,
      type: "stuck",
      prompt: interventionsByMode[mode.id].prompt,
      response: interventionResponse.trim() || action,
      created_at: new Date().toISOString(),
      session_resumed: true,
      session_completed: false,
    };
    addIntervention(intervention);
    if (mode.id === "builder" && interventionResponse.trim() && action === "Do this next") {
      const updated = { ...session, smallest_next_action: interventionResponse.trim(), updated_at: new Date().toISOString() };
      upsertSession(updated);
    }
    setInterventionResponse("");
    setSheet(null);
    void syncLocalData();
  }, [interventionResponse, mode, session]);

  const park = (event: FormEvent) => {
    event.preventDefault();
    if (!session || !parkedThought.trim()) return;
    addParkedThought({
      id: newId(),
      session_id: session.id,
      content: parkedThought.trim(),
      created_at: new Date().toISOString(),
    });
    setParkedThought("");
    setSheet(null);
    void syncLocalData();
  };

  if (session === undefined) return <main className="active-page" aria-busy="true" />;
  if (session === null || !mode) return (
    <main className="active-page missing">
      <p className="eyebrow">Mode Cards</p>
      <h1>Session not found.</h1>
      <button className="primary-button" onClick={() => router.replace("/")}>Return to Today</button>
    </main>
  );

  return (
    <main className={`active-page ${mode.id === "papa" ? "papa" : ""}`} style={{ "--mode": mode.colour } as React.CSSProperties}>
      <header>
        <span className="mode-dot" aria-hidden="true" />
        <p>{mode.name}</p>
        <div className="timer" role="timer" aria-live="off" aria-label={`${timerLabel}: ${formatDuration(timerValue)}`}>
          <span>{timerLabel}</span>
          <strong>{formatDuration(timerValue)}</strong>
        </div>
      </header>

      <section className="commitment-block">
        <p className="eyebrow">This is the job</p>
        <h1>{session.title}</h1>
        {session.completion_definition && <p className="definition"><span>Finished means</span>{session.completion_definition}</p>}
        {session.required_decision && <p className="definition"><span>Decision required</span>{session.required_decision}</p>}
        {session.smallest_next_action && <p className="next-action"><span>Next</span>{session.smallest_next_action}</p>}
      </section>

      <section className="mode-command">
        <h2>{mode.coreCommand}</h2>
        <ul>{mode.shortRules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
      </section>

      <section className="session-controls" aria-label="Session controls">
        <button className="stuck-button" onClick={() => setSheet("stuck")}>I’M STUCK</button>
        {(mode.id === "builder" || mode.id === "papa") && <button className="park-button" onClick={() => setSheet("park")}>PARK A THOUGHT</button>}
        <button className="end-button" onClick={() => setSheet("end")}>END SESSION</button>
      </section>

      {sheet === "stuck" && (
        <div className="sheet-backdrop" role="presentation">
          <section className="sheet intervention-sheet" role="dialog" aria-modal="true" aria-labelledby="stuck-title">
            <p className="eyebrow">{mode.name} intervention</p>
            <h2 id="stuck-title">{interventionsByMode[mode.id].prompt}</h2>
            {interventionsByMode[mode.id].acceptsResponse && (
              <div className="field">
                <label htmlFor="intervention-response">Write it once</label>
                <input id="intervention-response" autoFocus value={interventionResponse} onChange={(event) => setInterventionResponse(event.target.value)} maxLength={220} />
              </div>
            )}
            <div className="sheet-actions">
              {interventionsByMode[mode.id].actions.map((action, index) => (
                <button key={action} className={index === 0 ? "primary-button" : "secondary-button"} onClick={() => closeStuck(action)}>
                  {action}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {sheet === "park" && (
        <div className="sheet-backdrop" role="presentation">
          <form className="sheet" role="dialog" aria-modal="true" aria-labelledby="park-title" onSubmit={park}>
            <p className="eyebrow">Park it and return</p>
            <h2 id="park-title">What thought can wait?</h2>
            <div className="field">
              <label htmlFor="parked-thought">One line only</label>
              <input id="parked-thought" autoFocus value={parkedThought} onChange={(event) => setParkedThought(event.target.value)} maxLength={240} />
            </div>
            <div className="sheet-actions two">
              <button type="button" className="secondary-button" onClick={() => setSheet(null)}>Cancel</button>
              <button className="primary-button" disabled={!parkedThought.trim()}>Park thought</button>
            </div>
          </form>
        </div>
      )}

      {sheet === "end" && (
        <div className="sheet-backdrop" role="presentation">
          <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="end-title">
            <p className="eyebrow">End session</p>
            <h2 id="end-title">Are you ending the commitment?</h2>
            <div className="sheet-actions">
              <button className="primary-button" onClick={() => setSheet("complete")}>I completed it</button>
              <button className="secondary-button" onClick={() => setSheet("complete")}>I am intentionally stopping</button>
              <button className="danger-button" onClick={() => setSheet("complete")}>I am abandoning it</button>
              <button className="quiet-button" onClick={() => setSheet(null)}>Continue session</button>
            </div>
          </section>
        </div>
      )}

      {(sheet === "complete" || remaining === 0) && <CompletionSheet session={session} onContinue={() => setSheet(null)} />}

      <style jsx>{`
        .active-page { --mode: #202022; min-height: 100dvh; max-width: 760px; margin: 0 auto; padding: calc(24px + var(--safe-top)) max(22px, var(--safe-right)) calc(28px + var(--safe-bottom)) max(22px, var(--safe-left)); display: grid; grid-template-rows: auto 1fr auto auto; background: var(--background); }
        .missing { align-content: center; gap: 22px; }
        header { display: grid; grid-template-columns: 10px 1fr auto; align-items: center; gap: 10px; }
        .mode-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--mode); }
        header p { margin: 0; font-size: .78rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
        .timer { display: grid; justify-items: end; }
        .timer span { color: var(--muted); font-size: .68rem; text-transform: uppercase; letter-spacing: .08em; }
        .timer strong { font-variant-numeric: tabular-nums; font-size: 1.25rem; letter-spacing: -.02em; }
        .commitment-block { align-self: center; padding: 8vh 0 5vh; }
        .commitment-block h1 { margin: 14px 0 24px; max-width: 18ch; font-size: clamp(2.5rem, 11vw, 5rem); line-height: .96; letter-spacing: -.06em; }
        .definition, .next-action { display: grid; gap: 5px; margin: 12px 0 0; max-width: 48ch; line-height: 1.45; }
        .definition span, .next-action span { color: var(--muted); font-size: .72rem; font-weight: 760; letter-spacing: .08em; text-transform: uppercase; }
        .next-action { padding-left: 12px; border-left: 4px solid var(--mode); }
        .mode-command { padding: 24px 0; border-top: 1px solid var(--border); }
        .mode-command h2 { margin: 0; max-width: 24ch; font-size: clamp(1.35rem, 5.8vw, 2.2rem); line-height: 1.08; letter-spacing: -.035em; }
        .mode-command ul { display: flex; flex-wrap: wrap; gap: 7px 18px; margin: 18px 0 0; padding: 0; list-style: none; color: var(--muted); font-size: .84rem; }
        .mode-command li::before { content: "— "; color: var(--mode); }
        .session-controls { display: grid; grid-template-columns: 1fr auto; gap: 10px; padding-top: 22px; }
        .stuck-button { grid-column: 1 / -1; min-height: 62px; border: 0; border-radius: 16px; background: var(--mode); color: ${mode.id === "papa" || mode.id === "strategist" ? "#202022" : "white"}; font-weight: 850; letter-spacing: .04em; }
        .park-button, .end-button { min-height: 46px; border: 0; background: transparent; color: var(--muted); font-size: .75rem; font-weight: 760; letter-spacing: .06em; }
        .end-button { justify-self: end; }
        .intervention-sheet h2, .sheet h2 { margin: 14px 0 24px; font-size: clamp(1.8rem, 8vw, 3rem); line-height: 1.04; letter-spacing: -.045em; }
        .sheet-actions { display: grid; gap: 9px; margin-top: 24px; }
        .sheet-actions.two { grid-template-columns: 1fr 1fr; }
        .papa .mode-command ul { display: none; }
        .papa .commitment-block { text-align: center; }
        .papa .commitment-block h1 { margin-left: auto; margin-right: auto; }
      `}</style>
    </main>
  );
}

function CompletionSheet({ session, onContinue }: { session: Session; onContinue: () => void }) {
  const router = useRouter();
  const [outcome, setOutcome] = useState<SessionOutcome | "">("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [focus, setFocus] = useState<number | null>(null);
  const [decision, setDecision] = useState("");
  const strategistValid = session.mode_id !== "strategist" || (decision.trim() && nextAction.trim());
  const valid = outcome && reason && strategistValid;

  const complete = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const now = new Date();
    const updated: Session = {
      ...session,
      status: "completed",
      outcome: outcome as SessionOutcome,
      outcome_reason: reason,
      note: note.trim() || null,
      next_action: nextAction.trim() || null,
      final_decision: decision.trim() || null,
      focus_rating: focus,
      ended_at: now.toISOString(),
      actual_duration_seconds: elapsedSeconds(session.started_at, now.getTime()),
      updated_at: now.toISOString(),
    };
    upsertSession(updated);
    updateInterventions((item) => item.session_id === session.id ? { ...item, session_completed: outcome === "completed" } : item);
    void syncLocalData();
    router.replace("/history");
  };

  return (
    <div className="sheet-backdrop" role="presentation">
      <form className="sheet completion" role="dialog" aria-modal="true" aria-labelledby="completion-title" onSubmit={complete}>
        <p className="eyebrow">Close the block</p>
        <h2 id="completion-title">Did you complete the commitment?</h2>
        <div className="outcome-grid" role="group" aria-label="Outcome">
          {([
            ["completed", "Completed"], ["partly_completed", "Partly completed"],
            ["intentionally_stopped", "Intentionally stopped"], ["abandoned", "Abandoned"],
          ] as const).map(([value, label]) => (
            <button type="button" key={value} className="chip" aria-pressed={outcome === value} onClick={() => setOutcome(value)}>{label}</button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="reason">Reason</label>
          <select id="reason" value={reason} onChange={(event) => setReason(event.target.value)} required>
            <option value="">Select one</option>
            {reasons.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        {session.mode_id === "strategist" && (
          <>
            <div className="field"><label htmlFor="decision">Decision made</label><input id="decision" value={decision} onChange={(event) => setDecision(event.target.value)} required /></div>
            <div className="field"><label htmlFor="strategist-next">Next action</label><input id="strategist-next" value={nextAction} onChange={(event) => setNextAction(event.target.value)} required /></div>
          </>
        )}
        <details>
          <summary>Add optional detail</summary>
          <div className="optional">
            <div className="field"><label htmlFor="note">One-sentence note</label><input id="note" maxLength={240} value={note} onChange={(event) => setNote(event.target.value)} /></div>
            {session.mode_id !== "strategist" && <div className="field"><label htmlFor="next-action">Next physical step</label><input id="next-action" maxLength={200} value={nextAction} onChange={(event) => setNextAction(event.target.value)} /></div>}
            <fieldset>
              <legend>Focus rating</legend>
              <div className="focus-row">{[1,2,3,4,5].map((value) => <button type="button" key={value} className="chip" aria-pressed={focus === value} onClick={() => setFocus(value)}>{value}</button>)}</div>
            </fieldset>
          </div>
        </details>
        <div className="completion-actions">
          <button type="button" className="quiet-button" onClick={onContinue}>Continue session</button>
          <button className="primary-button" disabled={!valid}>Save session</button>
        </div>
        <style jsx>{`
          .completion { display: grid; gap: 18px; }
          .completion h2 { margin-bottom: 2px; }
          .outcome-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          .outcome-grid .chip { border-radius: 12px; }
          details { border-top: 1px solid var(--border); padding-top: 14px; }
          summary { cursor: pointer; font-weight: 700; }
          .optional { display: grid; gap: 16px; padding-top: 16px; }
          fieldset { margin: 0; padding: 0; border: 0; }
          legend { margin-bottom: 9px; font-weight: 700; font-size: .9rem; }
          .focus-row { display: flex; gap: 8px; }
          .focus-row .chip { width: 46px; padding: 0; }
          .completion-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        `}</style>
      </form>
    </div>
  );
}
