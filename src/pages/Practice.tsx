import { useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Loading, Message } from "@/components/Message";
import { Player } from "@/components/Player";
import { useAuth } from "@/lib/auth";
import { readDraft } from "@/lib/draft";
import type { Flow } from "@/lib/flow";
import { getFlow, getSharedFlow, logPractice } from "@/lib/savedFlows";
import { useLoad } from "@/lib/useLoad";

/** Shorter than this was a look around, not a practice. */
const MIN_LOGGED_SECONDS = 60;

/** Plays the draft (/practice), a saved flow (/flows/:id/practice) or a shared one (/s/:token/practice). */
export default function Practice() {
  const { id, token } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state, retry } = useLoad<Flow | null>(`${id ?? ""}/${token ?? ""}`, async () => {
    if (id) return (await getFlow(id))?.flow ?? null;
    if (token) return getSharedFlow(token);
    return readDraft();
  });
  const flowName = state.status === "ready" ? state.data?.name ?? "" : "";

  const finish = useCallback((seconds: number) => {
    if (!user || seconds < MIN_LOGGED_SECONDS) return;
    logPractice(flowName, seconds, id).catch(() => toast.error("We couldn't add this to your practice history."));
  }, [user, flowName, id]);

  if (state.status === "loading") return <Loading />;
  if (state.status === "error") return <Message title="We couldn't open this flow" body="Check your connection and try again." onRetry={retry} />;
  if (!state.data || state.data.steps.length === 0) return <Message title="There's nothing to practice yet" body="Build a flow first, then press Practice." />;
  const back = id ? `/flows/${id}` : token ? `/s/${token}` : "/build";
  return <Player flow={state.data} onExit={() => navigate(back)} onFinish={finish} />;
}
