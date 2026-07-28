import { notFound } from "next/navigation";
import { getMode } from "@/lib/modes";
import { SessionSetup } from "@/components/session/SessionSetup";

export default async function ModePage({ params }: { params: Promise<{ modeId: string }> }) {
  const { modeId } = await params;
  const mode = getMode(modeId);
  if (!mode) notFound();
  return <SessionSetup mode={mode} />;
}
