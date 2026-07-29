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
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session?.user));
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);
  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth` },
    });
    setBusy(false);
    setMessage(error ? error.message : "Check your email for the sign-in link.");
  };
  const signInWithGoogle = async () => {
    if (!supabase) return;
    setBusy(true);
    setMessage("Opening Google sign-in…");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth` },
    });
    if (error) {
      setBusy(false);
      setMessage(error.message);
    }
  };
  const signOut = async () => {
    await supabase?.auth.signOut();
    setSignedIn(false);
    setMessage("Signed out. Your local sessions remain on this device.");
  };
  const sync = async () => {
    setBusy(true);
    try {
      await syncLocalData();
      setMessage("Your sessions are up to date across devices.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sync could not be completed.");
    } finally {
      setBusy(false);
    }
  };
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
          <div className="signed-in-sync">
            <div className="demo-note"><strong>Automatic sync is on</strong><span>Changes upload after each session and this device checks for updates every 15 seconds while Mode Cards is open.</span></div>
            <div className="actions"><button className="primary-button" disabled={busy} onClick={() => void sync()}>Sync now</button><button className="secondary-button" disabled={busy} onClick={() => void signOut()}>Sign out</button></div>
          </div>
        ) : (
          <div className="auth-options">
            <button className="google-button" type="button" disabled={busy} onClick={() => void signInWithGoogle()}>
              <span aria-hidden="true">G</span>
              Continue with Google
            </button>
            <div className="auth-divider"><span>or use email</span></div>
            <form onSubmit={signIn}>
              <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
              <button className="primary-button" disabled={busy}>Email me a magic link</button>
            </form>
          </div>
        )}
        {message && <p role="status" className="status">{message}</p>}
      </section>
    </main>
  );
}
