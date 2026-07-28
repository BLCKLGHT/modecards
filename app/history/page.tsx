import type { Metadata } from "next";
import { Suspense } from "react";
import { HistoryScreen } from "@/components/history/HistoryScreen";

export const metadata: Metadata = { title: "History" };
export default function HistoryPage() {
  return (
    <Suspense fallback={<main className="app-page" aria-busy="true" />}>
      <HistoryScreen />
    </Suspense>
  );
}
