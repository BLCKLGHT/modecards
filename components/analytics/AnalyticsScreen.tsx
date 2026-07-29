"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BottomNav } from "@/components/navigation/BottomNav";
import { calculateMetrics, completionByDay, completionByHour, focusByMode, integrityTrend, modeUsage, sessionsInRange, type RangeKey } from "@/lib/analytics";
import { getMode } from "@/lib/modes";
import { listInterventions, listSessions, subscribeToStore } from "@/lib/storage/local";
import type { Intervention, Session } from "@/types";

const percent = (value: number) => `${Math.round(value * 100)}%`;
const minutes = (seconds: number) => `${Math.round(seconds / 60)}m`;

export function AnalyticsScreen() {
  const [range, setRange] = useState<RangeKey>("week");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  useEffect(() => {
    const refresh = () => {
      setSessions(listSessions().filter((session) => session.status === "completed"));
      setInterventions(listInterventions());
    };
    refresh();
    return subscribeToStore(refresh);
  }, []);
  const filtered = useMemo(() => sessionsInRange(sessions, range), [range, sessions]);
  const metrics = calculateMetrics(filtered, interventions);
  const usage = modeUsage(filtered);
  const dayData = completionByDay(filtered);
  const hourData = completionByHour(filtered);
  const focusData = focusByMode(filtered).filter((item) => item.sessions > 0);
  const trend = integrityTrend(sessions);
  const used = [...usage].sort((a, b) => b.sessions - a.sessions)[0];
  const insight = filtered.length >= 5 && used?.sessions
    ? `${used.name} was your most-used mode in this period, with ${used.completion}% of commitments completed.`
    : null;

  return (
    <>
      <main className="app-page wide-page">
        <header className="analytics-header">
          <div><p className="eyebrow">Mode Cards</p><h1 className="page-title">Analytics</h1><p className="lede">Patterns, without pressure.</p></div>
          <div className="range-picker" aria-label="Date range">
            {(["today", "week", "month", "year"] as RangeKey[]).map((item) => <button key={item} aria-pressed={range === item} onClick={() => setRange(item)}>{item}</button>)}
          </div>
        </header>

        <section className="metric-grid" aria-label="Summary metrics">
          <Metric label="Sessions started" value={String(metrics.started)} />
          <Metric label="Sessions completed" value={String(metrics.completed)} />
          <Metric label="Planned time" value={minutes(metrics.plannedSeconds)} />
          <Metric label="Actual time" value={minutes(metrics.actualSeconds)} />
          <Metric label="Average session" value={minutes(metrics.averageSeconds)} />
          <Metric label="Abandoned" value={String(metrics.abandoned)} />
          <Metric label="Average focus" value={metrics.ratedSessions ? `${metrics.averageFocus.toFixed(1)}/5` : "—"} />
          <Metric label="Sessions rated" value={String(metrics.ratedSessions)} />
        </section>

        <section className="integrity-grid" aria-label="Integrity rates">
          <Metric label="Commitments completed" value={percent(metrics.commitmentIntegrity)} />
          <Metric label="Recovered after getting stuck" value={percent(metrics.recoveryRate)} />
          <Metric label="Sessions lost to switching" value={percent(metrics.switchingRate)} />
          <Metric label="Decisions completed" value={percent(metrics.decisionClosureRate)} />
        </section>

        {insight && <p className="insight">{insight}</p>}

        {filtered.length === 0 ? <div className="empty-state surface">Complete a session to see useful patterns here.</div> : (
          <section className="charts">
            <ChartCard title="Mode usage">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={usage} layout="vertical" margin={{ left: 8, right: 18 }}>
                  <CartesianGrid stroke="#E4E4E1" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" width={72} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: "#F7F7F5" }} />
                  <Bar dataKey="sessions" radius={[0, 5, 5, 0]}>{usage.map((entry) => <Cell key={entry.name} fill={entry.colour} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Completion by day">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={dayData}>
                  <CartesianGrid stroke="#E4E4E1" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} axisLine={false} width={42} />
                  <Tooltip />
                  <Bar dataKey="rate" fill="#202022" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Completion by time of day">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={hourData}>
                  <CartesianGrid stroke="#E4E4E1" vertical={false} />
                  <XAxis dataKey="hour" tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} axisLine={false} width={42} />
                  <Tooltip />
                  <Bar dataKey="rate" fill="#55BE91" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Long-term commitment integrity">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={trend}>
                  <CartesianGrid stroke="#E4E4E1" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} axisLine={false} width={42} />
                  <Tooltip />
                  <Line type="monotone" dataKey="rate" stroke="#F20F4B" strokeWidth={3} dot={{ r: 4, fill: "#F20F4B" }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
            {focusData.length > 0 && (
              <ChartCard title="Average focus by mode">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={focusData} layout="vertical" margin={{ left: 8, right: 18 }}>
                    <CartesianGrid stroke="#E4E4E1" horizontal={false} />
                    <XAxis type="number" domain={[0, 5]} tickCount={6} tickLine={false} axisLine={false} />
                    <YAxis dataKey="name" type="category" width={72} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: "#F7F7F5" }} formatter={(value) => [`${value}/5`, "Focus"]} />
                    <Bar dataKey="rating" radius={[0, 5, 5, 0]}>
                      {focusData.map((entry) => <Cell key={entry.name} fill={entry.colour} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            )}
          </section>
        )}

        <section className="mode-rates surface">
          <h2>Completion by mode</h2>
          {usage.map((item) => <div key={item.name}><span><i style={{ background: getMode(item.name.toLowerCase())?.colour ?? item.colour }} />{item.name}</span><strong>{item.sessions ? `${item.completion}%` : "—"}</strong></div>)}
        </section>
      </main>
      <BottomNav />
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="metric surface"><strong>{value}</strong><span>{label}</span></article>;
}
function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <article className="chart-card surface"><h2>{title}</h2>{children}</article>;
}
