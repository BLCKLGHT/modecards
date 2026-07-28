"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { completeOnboarding } from "@/lib/storage/local";

const screens = [
  { number: "01", title: "Choose the mode for the moment.", body: "Pick the rules that belong to right now. Everything else can wait." },
  { number: "02", title: "Commit to one job.", body: "Define the activity, enter the mode and reduce your choices until the block is over." },
  { number: "03", title: "Stay in the mode.", body: "When unrelated thoughts appear, park them or ignore them. Do not change modes mid-session." },
];

export default function OnboardingPage() {
  const [index, setIndex] = useState(0);
  const router = useRouter();
  const finish = () => {
    completeOnboarding();
    router.replace("/");
  };
  return (
    <main className="onboarding">
      <div className="colour-bars" aria-hidden="true">
        {["#F20F4B", "#453393", "#55BE91", "#FFC417", "#9D258F"].map((colour) => <span key={colour} style={{ background: colour }} />)}
      </div>
      <section>
        <p className="eyebrow">Mode Cards · {screens[index].number} / 03</p>
        <h1>{screens[index].title}</h1>
        <p>{screens[index].body}</p>
      </section>
      <div className="actions">
        {index > 0 && <button className="quiet-button" onClick={() => setIndex(index - 1)}>Back</button>}
        <button className="primary-button" onClick={() => index === 2 ? finish() : setIndex(index + 1)}>
          {index === 2 ? "Choose a mode" : "Continue"}
        </button>
      </div>
      <style jsx>{`
        .onboarding { min-height: 100dvh; max-width: 700px; margin: 0 auto; padding: calc(26px + var(--safe-top)) max(22px, var(--safe-right)) calc(28px + var(--safe-bottom)); display: grid; grid-template-rows: auto 1fr auto; }
        .colour-bars { display: flex; gap: 7px; height: 7px; }
        .colour-bars span { flex: 1; border-radius: 999px; }
        section { align-self: center; padding: 10vh 0; }
        h1 { max-width: 12ch; margin: 24px 0 18px; font-size: clamp(2.7rem, 12vw, 5rem); line-height: .95; letter-spacing: -.06em; }
        section > p:last-child { max-width: 40ch; color: var(--muted); font-size: 1.1rem; line-height: 1.6; }
        .actions { display: flex; justify-content: flex-end; gap: 10px; }
        .primary-button { min-width: 160px; }
      `}</style>
    </main>
  );
}
