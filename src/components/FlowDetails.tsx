import { MAX_DESCRIPTION, MAX_NAME, flowSeconds, formatMinutes, type Flow } from "@/lib/flow";

export function FlowDetails({ flow, onChange }: { flow: Flow; onChange: (flow: Flow) => void }) {
  const field = "w-full rounded-md border border-transparent bg-transparent px-2 py-1 -mx-2 hover:border-input focus:border-input focus:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div>
      <h1 className="sr-only">{flow.name || "Untitled flow"}</h1>
      <input className={`${field} text-2xl font-bold sm:text-3xl`} aria-label="Flow name" placeholder="Name your flow"
        value={flow.name} maxLength={MAX_NAME} onChange={(e) => onChange({ ...flow, name: e.target.value })} />
      <p className="mt-1 text-muted-foreground">
        {flow.steps.length > 0 ? formatMinutes(flowSeconds(flow.steps)) : "0 min"}, {flow.steps.length} {flow.steps.length === 1 ? "pose" : "poses"}
      </p>
      <input className={`${field} mt-1`} aria-label="Description" placeholder="Add a description (optional)"
        value={flow.description} maxLength={MAX_DESCRIPTION} onChange={(e) => onChange({ ...flow, description: e.target.value })} />
    </div>
  );
}
