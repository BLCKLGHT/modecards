"use client";

import { useEffect, useMemo, useState } from "react";
import { BottomNav } from "@/components/navigation/BottomNav";
import { getMode } from "@/lib/modes";
import { listParkedThoughts, listSessions, subscribeToStore, updateParkedThought } from "@/lib/storage/local";
import { syncLocalData } from "@/lib/supabase/sync";
import type { ParkedThought, Session } from "@/types";

type IdeaView = "active" | "archived";

export function IdeasScreen() {
  const [thoughts, setThoughts] = useState<ParkedThought[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [view, setView] = useState<IdeaView>("active");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      setThoughts(listParkedThoughts());
      setSessions(listSessions());
    };
    refresh();
    return subscribeToStore(refresh);
  }, []);

  const sessionById = useMemo(
    () => new Map(sessions.map((session) => [session.id, session])),
    [sessions],
  );
  const activeCount = thoughts.filter((thought) => !thought.dismissed_at).length;
  const visible = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return thoughts
      .filter((thought) => view === "archived" ? Boolean(thought.dismissed_at) : !thought.dismissed_at)
      .filter((thought) => {
        if (!normalizedQuery) return true;
        const source = sessionById.get(thought.session_id);
        return `${thought.content} ${source?.title ?? ""}`.toLocaleLowerCase().includes(normalizedQuery);
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [query, sessionById, thoughts, view]);

  const updateIdea = (id: string, patch: Partial<ParkedThought>) => {
    updateParkedThought(id, patch);
    void syncLocalData().catch(() => undefined);
  };

  const copyIdea = async (thought: ParkedThought) => {
    await navigator.clipboard.writeText(thought.content);
    updateIdea(thought.id, { reviewed_at: new Date().toISOString() });
    setCopiedId(thought.id);
    window.setTimeout(() => setCopiedId((current) => current === thought.id ? null : current), 1800);
  };

  return (
    <>
      <main className="app-page">
        <header className="ideas-header">
          <div>
            <p className="eyebrow">Mode Cards</p>
            <h1 className="page-title">Parked ideas</h1>
            <p className="lede">Captured without distraction. Ready when you are.</p>
          </div>
          <span className="idea-count" aria-label={`${activeCount} active parked ${activeCount === 1 ? "idea" : "ideas"}`}>
            <strong>{activeCount}</strong>
            <span>Active</span>
          </span>
        </header>

        <section className="ideas-toolbar" aria-label="Idea controls">
          <div className="idea-tabs" role="group" aria-label="Idea status">
            <button aria-pressed={view === "active"} onClick={() => setView("active")}>Active</button>
            <button aria-pressed={view === "archived"} onClick={() => setView("archived")}>Archived</button>
          </div>
          <label className="idea-search">
            <span className="sr-only">Search parked ideas</span>
            <input type="search" placeholder="Search ideas" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </section>

        <section className="ideas-list" aria-label={`${view === "active" ? "Active" : "Archived"} parked ideas`}>
          {visible.length === 0 ? (
            <div className="empty-state surface">
              {query ? "No parked ideas match that search." : view === "active" ? "Ideas you park during a session will collect here." : "Archived ideas will appear here."}
            </div>
          ) : visible.map((thought) => {
            const source = sessionById.get(thought.session_id);
            const mode = source ? getMode(source.mode_id) : undefined;
            return (
              <article className="idea-card surface" key={thought.id}>
                <span className="idea-marker" style={{ background: mode?.colour ?? "var(--muted)" }} aria-hidden="true" />
                <div className="idea-body">
                  <p>{thought.content}</p>
                  <div className="idea-context">
                    <span>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(thought.created_at))}</span>
                    {source && <span>{mode?.name ?? "Session"} · {source.title}</span>}
                  </div>
                  <div className="idea-actions">
                    <button className="quiet-button" onClick={() => void copyIdea(thought)}>{copiedId === thought.id ? "Copied" : "Copy"}</button>
                    {view === "active" ? (
                      <button className="quiet-button" onClick={() => updateIdea(thought.id, { dismissed_at: new Date().toISOString(), reviewed_at: new Date().toISOString() })}>Archive</button>
                    ) : (
                      <button className="quiet-button" onClick={() => updateIdea(thought.id, { dismissed_at: null })}>Restore</button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </main>
      <BottomNav />
    </>
  );
}
