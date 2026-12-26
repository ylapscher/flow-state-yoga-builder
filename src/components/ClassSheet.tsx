import { FOCUS_LABELS, LEVEL_LABELS } from "@/data/labels";
import { PHASE_LABELS, getPose } from "@/data/poses";
import { flowSeconds, formatClock, formatMinutes, groupByPhase, type Flow } from "@/lib/flow";

/** One-page class plan. Only appears on paper. */
export function ClassSheet({ flow }: { flow: Flow }) {
  return (
    <section className="hidden text-black print:block" aria-hidden="true">
      <h1 className="text-2xl font-bold">{flow.name}</h1>
      <p>{formatMinutes(flowSeconds(flow.steps))}, {LEVEL_LABELS[flow.options.level].toLowerCase()}, {FOCUS_LABELS[flow.options.focus].toLowerCase()}</p>
      {flow.description && <p className="mt-1">{flow.description}</p>}
      {groupByPhase(flow.steps).map((group, g) => (
        <div key={g} className="mt-3">
          <h2 className="border-b border-black font-bold">{PHASE_LABELS[group.phase]}</h2>
          <table className="w-full text-sm">
            <tbody>
              {group.steps.map((step) => {
                const pose = getPose(step.poseId);
                const start = flowSeconds(flow.steps.slice(0, flow.steps.indexOf(step)));
                return (
                  <tr key={step.id} className="break-inside-avoid align-top">
                    <td className="w-14 py-0.5 tabular-nums">{formatClock(start)}</td>
                    <td className="py-0.5"><strong>{pose.name}</strong>{step.note && <> – {step.note}</>}</td>
                    <td className="w-32 py-0.5 text-right tabular-nums">{formatClock(step.seconds)}{pose.sided && " each side"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}
