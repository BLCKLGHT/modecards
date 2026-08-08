import type { Metadata } from "next";
import { IdeasScreen } from "@/components/ideas/IdeasScreen";

export const metadata: Metadata = { title: "Ideas" };

export default function IdeasPage() {
  return <IdeasScreen />;
}
