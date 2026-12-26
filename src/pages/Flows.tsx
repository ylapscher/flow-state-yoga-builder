import { useState } from "react";
import { Link } from "react-router-dom";
import { Link2, Play, Plus } from "lucide-react";
import { FOCUS_LABELS, LEVEL_LABELS } from "@/data/labels";
import { Loading, Message } from "@/components/Message";
import { Button } from "@/components/ui/button";
import { flowSeconds, formatMinutes } from "@/lib/flow";
import { listFlows, listPractice, type PracticeSession } from "@/lib/savedFlows";
import { useLoad } from "@/lib/useLoad";

export default function Flows() {
  const { state, retry } = useLoad("flows", () => Promise.all([listFlows(), listPractice()]));
  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <Message title="We couldn't load your flows" body="Check your connection and try again." onRetry={retry} />;
  const [flows, practice] = state.data;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">My flows</h1>
        <Button asChild><Link to="/build"><Plus /> New flow</Link></Button>
      </div>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_300px]">
        {flows.length === 0 ? (
          <p className="h-fit rounded-lg border bg-card p-8 text-center text-muted-foreground">
            Nothing saved yet. Build a flow and press Save to keep it here.
          </p>
        ) : (
          <ul className="h-fit overflow-hidden rounded-lg border bg-card">
            {flows.map(({ id, flow, shareToken }) => (
              <li key={id} className="flex items-center gap-2 border-b pr-3 last:border-b-0 hover:bg-muted/60">
                <Link to={`/flows/${id}`} className="min-w-0 flex-1 px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{flow.name}</span>
                    {shareToken && <Link2 className="h-4 w-4 shrink-0 text-primary" aria-label="Shared by link" />}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {formatMinutes(flowSeconds(flow.steps))}, {LEVEL_LABELS[flow.options.level].toLowerCase()}, {FOCUS_LABELS[flow.options.focus].toLowerCase()}
                  </span>
                </Link>
                <Button variant="outline" size="icon" className="h-11 w-11 rounded-full" asChild>
                  <Link to={`/flows/${id}/practice`} aria-label={`Practice ${flow.name}`}><Play /></Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
        <History sessions={practice} />
      </div>
    </div>
  );
}

function History({ sessions }: { sessions: PracticeSession[] }) {
  const [weekAgo] = useState(() => Date.now() - 7 * 24 * 60 * 60 * 1000);
  const week = sessions.filter((s) => Date.parse(s.completedAt) > weekAgo);
  return (
    <section>
      <h2 className="text-lg font-bold">Your practice</h2>
      {sessions.length === 0 ? (
        <p className="mt-2 text-muted-foreground">Finish a flow and it shows up here.</p>
      ) : (
        <>
          <p className="mt-2">
            {week.length === 0 ? "Nothing in the last 7 days." : (
              <>Last 7 days: <strong>{week.length} {week.length === 1 ? "practice" : "practices"}, {formatMinutes(week.reduce((t, s) => t + s.seconds, 0))}</strong></>
            )}
          </p>
          <ul className="mt-3 text-sm">
            {sessions.slice(0, 8).map((s) => (
              <li key={s.id} className="flex justify-between gap-3 border-t py-2">
                <span className="truncate">{s.flowName}</span>
                <span className="shrink-0 text-muted-foreground">
                  {new Date(s.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}, {formatMinutes(s.seconds)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
