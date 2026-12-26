import { PHASE_LABELS, getPose } from "@/data/poses";
import { formatClock, groupByPhase, type FlowStep } from "@/lib/flow";

/** Read-only view of a flow. */
export function StepList({ steps }: { steps: FlowStep[] }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      {groupByPhase(steps).map((group, i) => (
        <section key={i}>
          <h2 className="border-b bg-muted px-4 py-1.5 text-sm font-semibold text-primary">{PHASE_LABELS[group.phase]}</h2>
          <ul>
            {group.steps.map((step) => {
              const pose = getPose(step.poseId);
              return (
                <li key={step.id} className="flex justify-between gap-4 border-b px-4 py-3">
                  <div>
                    <p className="font-semibold">{pose.name}</p>
                    {step.note && <p className="text-sm">{step.note}</p>}
                  </div>
                  <p className="shrink-0 text-right tabular-nums">
                    {formatClock(step.seconds)}
                    {pose.sided && <span className="block text-sm text-muted-foreground">each side</span>}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
