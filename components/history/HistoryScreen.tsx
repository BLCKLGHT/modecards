"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BottomNav } from "@/components/navigation/BottomNav";
import { MODES, getMode } from "@/lib/modes";
import { listParkedThoughts, listSessions, subscribeToStore, updateParkedThought } from "@/lib/storage/local";
import { formatDuration } from "@/lib/sessions/timer";
import type { ParkedThought, Session } from "@/types";

const outcomeLabel = (value?: string | null) => value ? value.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase()) : "Active";
const historyOpenedAt = Date.now();

export function HistoryScreen() {
  const params = useSearchParams();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [thoughts, setThoughts] = useState<ParkedThought[]>([]);
  const [mode, setMode] = useState("all");
  const [outcome, setOutcome] = useState("all");
  const [range, setRange] = useState("all");
  const [selected, setSelected] = useState<string | null>(params.get("session"));

  useEffect(() => {
    const refresh = () => {
      setSessions(listSessions().filter((session) => session.status === "completed"));
      setThoughts(listParkedThoughts());
    };
    refresh();
    return subscribeToStore(refresh);
  }, []);

  const filtered = useMemo(() => sessions.filter((session) => {
    if (mode !== "all" && session.mode_id !== mode) return false;
    if (outcome !== "all" && session.outcome !== outcome) return false;
    if (range !== "all") {
      const days = Number(range);
      if (new Date(session.started_at).getTime() < historyOpenedAt - days * 86400000) return false;
    }
    return true;
  }), [mode, outcome, range, sessions]);
  const detail = selected ? sessions.find((session) => session.id === selected) : undefined;
  const detailThoughts = detail ? thoughts.filter((thought) => thought.session_id === detail.id && !thought.dismissed_at) : [];

  const copyThought = async (thought: ParkedThought) => {
    await navigator.clipboard.writeText(thought.content);
    updateParkedThought(thought.id, { reviewed_at: new Date().toISOString() });
  };

  return (
    <>
      <main className="app-page">
        <p className="eyebrow">Mode Cards</p>
        <h1 className="page-title">History</h1>
        <p className="lede">A plain record of commitments made.</p>
        <section className="filters" aria-label="History filters">
          <label><span>Mode</span><select value={mode} onChange={(event) => setMode(event.target.value)}><option value="all">All modes</option>{MODES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label><span>Outcome</span><select value={outcome} onChange={(event) => setOutcome(event.target.value)}><option value="all">All outcomes</option><option value="completed">Completed</option><option value="partly_completed">Partly completed</option><option value="intentionally_stopped">Intentionally stopped</option><option value="abandoned">Abandoned</option></select></label>
          <label><span>Date</span><select value={range} onChange={(event) => setRange(event.target.value)}><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="365">Last year</option></select></label>
        </section>

        <section className="history-list" aria-label="Sessions">
          {filtered.length === 0 ? <div className="empty-state surface">Completed sessions will appear here.</div> : filtered.map((session) => {
            const itemMode = getMode(session.mode_id)!;
            return (
              <button className="history-row surface" onClick={() => setSelected(session.id)} key={session.id}>
                <span className="row-marker" style={{ background: itemMode.colour }} aria-label={`${itemMode.name} colour`} />
                <span className="row-main">
                  <span className="row-meta">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.started_at))}</span>
                  <strong>{session.title}</strong>
                  <span>{itemMode.name} · {outcomeLabel(session.outcome)}</span>
                </span>
                <span className="row-time">
                  <strong>{session.actual_duration_seconds ? Math.round(session.actual_duration_seconds / 60) : 0}m</strong>
                  <span>of {session.planned_duration_seconds ? `${Math.round(session.planned_duration_seconds / 60)}m` : "open"}</span>
                </span>
              </button>
            );
          })}
        </section>
      </main>
      <BottomNav />
      {detail && (
        <div className="sheet-backdrop" role="presentation">
          <section className="sheet details" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <div className="detail-header">
              <div><p className="eyebrow">{getMode(detail.mode_id)?.name}</p><h2 id="detail-title">{detail.title}</h2></div>
              <button className="quiet-button" onClick={() => setSelected(null)} aria-label="Close details">Close</button>
            </div>
            <dl>
              <div><dt>Started</dt><dd>{new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "short" }).format(new Date(detail.started_at))}</dd></div>
              <div><dt>Planned</dt><dd>{detail.planned_duration_seconds ? formatDuration(detail.planned_duration_seconds) : "Open-ended"}</dd></div>
              <div><dt>Actual</dt><dd>{formatDuration(detail.actual_duration_seconds ?? 0)}</dd></div>
              <div><dt>Outcome</dt><dd>{outcomeLabel(detail.outcome)}</dd></div>
              {detail.completion_definition && <div><dt>Finished meant</dt><dd>{detail.completion_definition}</dd></div>}
              {detail.final_decision && <div><dt>Decision</dt><dd>{detail.final_decision}</dd></div>}
              {detail.next_action && <div><dt>Next action</dt><dd>{detail.next_action}</dd></div>}
              {detail.note && <div><dt>Note</dt><dd>{detail.note}</dd></div>}
            </dl>
            {detailThoughts.length > 0 && (
              <section className="thoughts">
                <h3>Parked thoughts</h3>
                {detailThoughts.map((thought) => (
                  <article key={thought.id}>
                    <p>{thought.content}</p>
                    <div>
                      <button className="quiet-button" onClick={() => void copyThought(thought)}>Copy as text</button>
                      <button className="quiet-button" onClick={() => updateParkedThought(thought.id, { dismissed_at: new Date().toISOString(), reviewed_at: new Date().toISOString() })}>Dismiss</button>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </section>
        </div>
      )}
      <style jsx>{`
        .filters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 30px 0 18px; }
        .filters label { display: grid; gap: 6px; }
        .filters span { color: var(--muted); font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
        .filters select { min-width: 0; min-height: 46px; padding: 0 8px; border: 1px solid var(--border); border-radius: 11px; background: white; font-size: .83rem; }
        .history-list { display: grid; gap: 9px; }
        .history-row { width: 100%; display: grid; grid-template-columns: 5px 1fr auto; gap: 14px; align-items: center; min-height: 106px; padding: 14px; text-align: left; }
        .history-row:hover { border-color: #c8c8c4; }
        .row-marker { align-self: stretch; border-radius: 5px; }
        .row-main { min-width: 0; display: grid; gap: 4px; }
        .row-main strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .row-main > span:last-child, .row-meta, .row-time span { color: var(--muted); font-size: .76rem; }
        .row-time { display: grid; justify-items: end; gap: 3px; }
        .row-time strong { font-size: 1.05rem; }
        .details { display: grid; gap: 22px; }
        .detail-header { display: flex; justify-content: space-between; gap: 14px; }
        .detail-header h2 { margin: 10px 0 0; font-size: 2rem; line-height: 1; letter-spacing: -.04em; }
        dl { display: grid; gap: 0; margin: 0; }
        dl div { display: grid; grid-template-columns: 110px 1fr; gap: 14px; padding: 13px 0; border-top: 1px solid var(--border); }
        dt { color: var(--muted); font-size: .78rem; }
        dd { margin: 0; line-height: 1.4; }
        .thoughts { border-top: 1px solid var(--border); }
        .thoughts h3 { margin: 20px 0 10px; }
        .thoughts article { padding: 10px 0; border-bottom: 1px solid var(--border); }
        .thoughts article p { margin: 0 0 4px; }
        .thoughts article div { display: flex; justify-content: flex-end; }
        @media (max-width: 440px) { .filters { grid-template-columns: 1fr; } .filters label { grid-template-columns: 72px 1fr; align-items: center; } }
      `}</style>
    </>
  );
}
