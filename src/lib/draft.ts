import { useCallback, useState } from "react";
import { parseFlow, type Flow } from "@/lib/flow";

const KEY = "yoga-flow:draft";

/** The flow being built, kept in this browser until it is saved to an account. */
export function readDraft(): Flow | null {
  try {
    const flow = parseFlow(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return flow && flow.steps.length > 0 ? flow : null;
  } catch {
    return null;
  }
}

export function writeDraft(flow: Flow | null) {
  try {
    if (flow) localStorage.setItem(KEY, JSON.stringify(flow));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be full or blocked. The flow still works until the page closes.
  }
}

export function useDraft() {
  const [draft, setDraftState] = useState(readDraft);
  const setDraft = useCallback((flow: Flow | null) => {
    writeDraft(flow);
    setDraftState(flow);
  }, []);
  return [draft, setDraft] as const;
}
