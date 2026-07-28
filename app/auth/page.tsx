"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { syncLocalData } from "@/lib/supabase/sync";

export default function AuthPage() {
  const supabase = getSupabaseClient();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase?.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user)));
  }, [supabase]);
  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/` } });
    setMessage(error ? error.message : "Check your email for the sign-in link.");
  };
  const signOut = async () => {
    await supabase?.auth.signOut();
    setSignedIn(false);
    setMessage("Signed out. Your local sessions remain on this device.");
  };
  const sync = async () => { await syncLocalData(); setMessage("Your local and Supabase records are synchronised."); };
  return (
    <main className="app-page auth-page">
      <Link href="/" className="back-link">← Today</Link>
      <section className="auth-card surface">
        <p className="eyebrow">Optional sync</p>
        <h1>{signedIn ? "You’re signed in." : "Keep sessions across devices."}</h1>
        <p>Mode Cards works locally without an account. Sign in by email to sync when Supabase is configured.</p>
        {!supabase ? (
          <div className="demo-note"><strong>Local-only mode</strong><span>Supabase environment variables are not configured. Every primary flow still works on this device.</span></div>
        ) : signedIn ? (
          <div className="actions"><button className="primary-button" onClick={() => void sync()}>Sync now</button><button className="secondary-button" onClick={() => void signOut()}>Sign out</button></div>
        ) : (
          <form onSubmit={signIn}>
            <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
            <button className="primary-button">Email me a magic link</button>
          </form>
        )}
        {message && <p role="status" className="status">{message}</p>}
      </section>
      <style jsx>{`
        .back-link { display: inline-grid; place-items: center; min-height: 44px; color: var(--muted); font-weight: 680; }
        .auth-card { margin-top: 8vh; padding: clamp(22px, 6vw, 42px); }
        h1 { margin: 18px 0 12px; font-size: clamp(2.2rem, 9vw, 4rem); line-height: .98; letter-spacing: -.055em; }
        .auth-card > p:not(.eyebrow):not(.status) { color: var(--muted); line-height: 1.55; }
        form { display: grid; gap: 14px; margin-top: 28px; }
        .demo-note { display: grid; gap: 6px; margin-top: 26px; padding: 16px; background: var(--background); border-radius: 13px; }
        .demo-note span, .status { color: var(--muted); line-height: 1.45; }
        .actions { display: flex; gap: 10px; margin-top: 26px; }
      `}</style>
    </main>
  );
}
