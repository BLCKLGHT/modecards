import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="app-page" style={{ display: "grid", alignContent: "center", gap: 18 }}>
      <p className="eyebrow">Mode Cards</p>
      <h1 className="page-title">You’re offline.</h1>
      <p className="lede">Your active session is safe on this device. Reopen Mode Cards from your Home Screen or try again when a connection returns.</p>
      <Link className="primary-button" style={{ display: "grid", placeItems: "center", marginTop: 14 }} href="/">Return to Mode Cards</Link>
    </main>
  );
}
