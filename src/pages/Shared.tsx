import { useNavigate, useParams } from "react-router-dom";
import { Pencil, Play } from "lucide-react";
import { Loading, Message } from "@/components/Message";
import { FOCUS_LABELS, LEVEL_LABELS } from "@/data/labels";
import { StepList } from "@/components/StepList";
import { Button } from "@/components/ui/button";
import { readDraft, writeDraft } from "@/lib/draft";
import { flowSeconds, formatMinutes } from "@/lib/flow";
import { getSharedFlow } from "@/lib/savedFlows";
import { useLoad } from "@/lib/useLoad";

export default function Shared() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { state, retry } = useLoad(token, () => getSharedFlow(token));
  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <Message title="We couldn't open this flow" body="Check your connection and try again." onRetry={retry} />;
  const flow = state.data;
  if (!flow || flow.steps.length === 0) return <Message title="This link isn't active" body="The person who shared it may have turned it off." />;

  const copy = () => {
    const draft = readDraft();
    if (draft && !window.confirm(`Replace the flow you were building, “${draft.name || "Untitled"}”?`)) return;
    writeDraft(flow);
    navigate("/build");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">{flow.name}</h1>
      <p className="mt-1 text-muted-foreground">
        {formatMinutes(flowSeconds(flow.steps))}, {LEVEL_LABELS[flow.options.level].toLowerCase()}, {FOCUS_LABELS[flow.options.focus].toLowerCase()}
      </p>
      {flow.description && <p className="mt-3">{flow.description}</p>}
      <div className="my-6 flex flex-wrap gap-2">
        <Button size="lg" onClick={() => navigate(`/s/${token}/practice`)}><Play /> Practice</Button>
        <Button size="lg" variant="outline" onClick={copy}><Pencil /> Make my own version</Button>
      </div>
      <StepList steps={flow.steps} />
    </div>
  );
}
