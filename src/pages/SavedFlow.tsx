import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Play, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ClassSheet } from "@/components/ClassSheet";
import { FlowDetails } from "@/components/FlowDetails";
import { FlowEditor } from "@/components/FlowEditor";
import { Loading, Message } from "@/components/Message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Flow } from "@/lib/flow";
import { deleteFlow, getFlow, setSharing, updateFlow, type SavedFlow as Saved } from "@/lib/savedFlows";
import { useAutosave } from "@/lib/useAutosave";
import { useLoad } from "@/lib/useLoad";

export default function SavedFlow() {
  const { id = "" } = useParams();
  const { state, retry } = useLoad(id, () => getFlow(id));
  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <Message title="We couldn't open this flow" body="Check the link and your connection, then try again." onRetry={retry} />;
  if (!state.data) return <Message title="Flow not found" body="It may have been deleted, or it belongs to another account." />;
  return <Editor key={id} saved={state.data} />;
}

function Editor({ saved }: { saved: Saved }) {
  const { id } = saved;
  const navigate = useNavigate();
  const [flow, setFlow] = useState(saved.flow);
  const { status, queue, flush } = useAutosave((next: Flow) => updateFlow(id, next));
  const incomplete = !flow.name.trim() ? "Add a name to save" : flow.steps.length === 0 ? "Add a pose to save" : null;

  const change = (next: Flow) => {
    setFlow(next);
    if (next.name.trim() && next.steps.length > 0) queue(next);
  };

  const practice = async () => {
    if (await flush()) navigate(`/flows/${id}/practice`);
    else toast.error("Your last change isn't saved yet. Check your connection and try again.");
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${flow.name}”? This can't be undone.`)) return;
    try {
      await flush();
      await deleteFlow(id);
      toast("Flow deleted.");
      navigate("/flows", { replace: true });
    } catch {
      toast.error("Couldn't delete this flow. Try again.");
    }
  };

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-6 print:hidden sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/flows" className="flex items-center gap-1.5 py-2 text-sm font-medium hover:underline"><ArrowLeft className="h-4 w-4" /> My flows</Link>
          <p role="status" className="text-sm text-muted-foreground">
            {incomplete ?? (status === "saving" ? "Saving…" : status === "saved" ? "Saved" : (
              <span className="text-destructive">Not saved. <button type="button" className="underline" onClick={() => void flush()}>Try again</button></span>
            ))}
          </p>
        </div>
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0">
            <FlowDetails flow={flow} onChange={change} />
            <div className="my-5 flex flex-wrap gap-2">
              <Button disabled={incomplete !== null} onClick={practice}><Play /> Practice</Button>
              <Button variant="outline" disabled={flow.steps.length === 0} onClick={() => window.print()}><Printer /> Print</Button>
              <Button variant="ghost" onClick={remove}><Trash2 /> Delete</Button>
            </div>
            <FlowEditor flow={flow} onChange={change} />
          </div>
          <Sharing id={id} initialToken={saved.shareToken} />
        </div>
      </div>
      <ClassSheet flow={flow} />
    </>
  );
}

function Sharing({ id, initialToken }: { id: string; initialToken: string | null }) {
  const [token, setToken] = useState(initialToken);
  const [busy, setBusy] = useState(false);
  const link = token && `${window.location.origin}/s/${token}`;

  const toggle = async () => {
    setBusy(true);
    try {
      setToken(await setSharing(id, !token));
    } catch {
      toast.error("Couldn't change sharing. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!);
      toast("Link copied.");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it yourself.");
    }
  };

  return (
    <aside aria-label="Sharing" className="h-fit rounded-xl border bg-card p-5 lg:sticky lg:top-6">
      <h2 className="text-lg font-bold">Share with students</h2>
      {link ? (
        <>
          <p className="mt-1 text-muted-foreground">Anyone with this link can see the flow, including your notes, and practice it.</p>
          <div className="mt-4 flex gap-2">
            <Input readOnly value={link} aria-label="Share link" onFocus={(e) => e.target.select()} />
            <Button variant="outline" size="icon" className="shrink-0" aria-label="Copy link" onClick={copy}><Copy /></Button>
          </div>
          <Button variant="ghost" className="mt-2 px-0 hover:bg-transparent hover:underline" disabled={busy} onClick={toggle}>Stop sharing</Button>
        </>
      ) : (
        <>
          <p className="mt-1 text-muted-foreground">Only you can see this flow. Create a link to let others practice it.</p>
          <Button variant="secondary" className="mt-4 w-full" disabled={busy} onClick={toggle}>Create a link</Button>
        </>
      )}
    </aside>
  );
}
