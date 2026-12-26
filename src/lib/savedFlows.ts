import { MAX_NAME, parseFlow, type Flow } from "@/lib/flow";
import { requireNeon } from "@/lib/neon";

export interface SavedFlow {
  id: string;
  shareToken: string | null;
  updatedAt: string;
  flow: Flow;
}

export interface PracticeSession {
  id: string;
  flowName: string;
  seconds: number;
  completedAt: string;
}

const COLUMNS = "id, name, description, options, steps, share_token, updated_at";

interface FlowRow {
  id: string;
  share_token: string | null;
  updated_at: string;
}

function fromRow(row: FlowRow): SavedFlow | null {
  const flow = parseFlow(row);
  return flow && { id: row.id, shareToken: row.share_token, updatedAt: row.updated_at, flow };
}

const toRow = (flow: Flow) => ({
  name: flow.name.trim(), description: flow.description, options: flow.options, steps: flow.steps,
});

/** Turns a Data API result into a value or a thrown error, so failures are never ignored. */
function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

export async function listFlows(): Promise<SavedFlow[]> {
  const rows = unwrap(await requireNeon().from("flows").select(COLUMNS).order("updated_at", { ascending: false }));
  return (rows as FlowRow[]).map(fromRow).filter((f) => f !== null);
}

export async function getFlow(id: string): Promise<SavedFlow | null> {
  const row = unwrap(await requireNeon().from("flows").select(COLUMNS).eq("id", id).maybeSingle());
  return row ? fromRow(row as FlowRow) : null;
}

export async function createFlow(flow: Flow): Promise<string> {
  const row = unwrap(await requireNeon().from("flows").insert(toRow(flow)).select("id").single());
  return (row as { id: string }).id;
}

export async function updateFlow(id: string, flow: Flow): Promise<void> {
  const rows = unwrap(await requireNeon().from("flows").update(toRow(flow)).eq("id", id).select("id"));
  // No matching row means it was deleted, or the session ended.
  if ((rows as unknown[]).length === 0) throw new Error("This flow is no longer available.");
}

export async function deleteFlow(id: string): Promise<void> {
  unwrap(await requireNeon().from("flows").delete().eq("id", id));
}

export async function setSharing(id: string, enabled: boolean): Promise<string | null> {
  return unwrap(await requireNeon().rpc("set_flow_sharing", { flow_id: id, enabled })) as string | null;
}

export async function getSharedFlow(token: string): Promise<Flow | null> {
  return parseFlow(unwrap(await requireNeon().rpc("get_shared_flow", { token })));
}

export async function logPractice(flowName: string, seconds: number, flowId?: string): Promise<void> {
  unwrap(await requireNeon().from("practice_sessions").insert({
    flow_id: flowId ?? null,
    flow_name: flowName.trim().slice(0, MAX_NAME) || "Untitled flow",
    seconds: Math.max(1, Math.round(seconds)),
  }));
}

export async function listPractice(): Promise<PracticeSession[]> {
  const rows = unwrap(await requireNeon().from("practice_sessions")
    .select("id, flow_name, seconds, completed_at").order("completed_at", { ascending: false }).limit(100));
  return (rows as { id: string; flow_name: string; seconds: number; completed_at: string }[])
    .map((r) => ({ id: r.id, flowName: r.flow_name, seconds: r.seconds, completedAt: r.completed_at }));
}
