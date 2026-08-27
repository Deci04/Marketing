import { redirect } from "next/navigation";
import { currentContext } from "@/lib/current";
import { listExtractedTopics, listWheelTopics } from "@/lib/dibattitino";
import { DebateWheel } from "@/components/dibattitino/wheel";
import { TopicsPanel } from "@/components/dibattitino/topics-panel";

export default async function DibattitinoPage() {
  const ctx = await currentContext();
  if (!ctx) redirect("/login");

  const [inWheel, extracted] = await Promise.all([
    listWheelTopics(ctx.workspaceId),
    listExtractedTopics(ctx.workspaceId),
  ]);

  const topics = inWheel.map((t) => ({ id: t.id, text: t.text }));
  const usciti = extracted.map((t) => ({ id: t.id, text: t.text }));

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-10">
      <header className="px-1">
        <h1 className="text-2xl">Dibattitino</h1>
        <p className="text-sm text-muted-foreground">
          Gli argomenti nella ruota, uno alla volta: quello che esce si dibatte e
          lascia il posto agli altri.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <section className="rounded-3xl border border-border bg-card px-4 py-6 shadow-[0_1px_2px_rgba(26,24,19,0.04)]">
          <DebateWheel topics={topics} />
        </section>

        <TopicsPanel inWheel={topics} extracted={usciti} />
      </div>
    </div>
  );
}
