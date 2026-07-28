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
    </main>
  );
}
