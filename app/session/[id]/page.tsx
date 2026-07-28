import { ActiveSession } from "@/components/session/ActiveSession";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActiveSession id={id} />;
}
