import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Play, Printer, Save, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { ClassSheet } from "@/components/ClassSheet";
import { FlowDetails } from "@/components/FlowDetails";
import { FlowEditor } from "@/components/FlowEditor";
import { OptionPicker } from "@/components/OptionPicker";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useDraft } from "@/lib/draft";
import { DEFAULT_OPTIONS, type Flow } from "@/lib/flow";
import { generateFlow, randomSeed } from "@/lib/generateFlow";
import { accountsEnabled } from "@/lib/neon";
import { createFlow } from "@/lib/savedFlows";

export default function Build() {
  const [draft, setDraft] = useDraft();
  const [options, setOptions] = useState(draft?.options ?? DEFAULT_OPTIONS);
  const [saving, setSaving] = useState(false);
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const generate = () => {
    const before = draft;
    const next = generateFlow(options, randomSeed());
    setDraft(next);
    if (before) toast("Here's a new flow.", { action: { label: "Undo", onClick: () => setDraft(before) } });
  };

  const save = async (flow: Flow) => {
    if (!flow.name.trim() || flow.steps.length === 0) {
      toast.error(flow.steps.length === 0 ? "Add a pose before saving." : "Give your flow a name before saving.");
      return;
    }
    if (!user) {
      navigate(`/sign-in?next=${encodeURIComponent("/build?save=1")}`);
      return;
    }
    setSaving(true);
    try {
      const id = await createFlow(flow);
      setDraft(null);
      toast.success("Saved to your flows.");
      navigate(`/flows/${id}`, { replace: true });
    } catch (error) {
      toast.error(`Couldn't save your flow. ${(error as Error).message}`);
      setSaving(false);
    }
  };

  // Coming back from the sign-in email: finish the save that was started.
  const resumed = useRef(false);
  const shouldResume = params.has("save") && !loading;
  useEffect(() => {
    if (!shouldResume || resumed.current) return;
    resumed.current = true;
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once, to finish what the person started
    if (user && draft) void save(draft);
    else if (user) toast("You're signed in. Your unsaved flow is in the browser where you built it.", { duration: 10_000 });
  });

  if (!draft) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold">Build a flow</h1>
        <form className="mt-6 rounded-xl border bg-card p-4 sm:p-6" onSubmit={(e) => { e.preventDefault(); generate(); }}>
          <OptionPicker value={options} onChange={setOptions} />
          <Button type="submit" size="lg" className="mt-6 h-12 w-full text-base">Create my flow</Button>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 print:hidden sm:px-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <FlowDetails flow={draft} onChange={setDraft} />
          <div className="my-5 flex flex-wrap gap-2">
            <Button disabled={draft.steps.length === 0} onClick={() => navigate("/practice")}><Play /> Practice</Button>
            {accountsEnabled && (
              <Button variant="outline" disabled={saving || loading} onClick={() => save(draft)}><Save /> {saving ? "Saving…" : "Save"}</Button>
            )}
            <Button variant="outline" disabled={draft.steps.length === 0} onClick={() => window.print()}><Printer /> Print</Button>
          </div>
          <FlowEditor flow={draft} onChange={setDraft} />
        </div>
        <aside aria-label="Flow options" className="h-fit rounded-xl border bg-card p-4 sm:p-5 lg:sticky lg:top-6">
          <h2 className="mb-4 text-lg font-bold">Try another</h2>
          <OptionPicker value={options} onChange={setOptions} />
          <Button variant="secondary" className="mt-5 h-11 w-full" onClick={generate}><Shuffle /> New flow</Button>
        </aside>
      </div>
      <ClassSheet flow={draft} />
    </>
  );
}
