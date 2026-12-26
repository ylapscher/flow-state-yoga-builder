import { useCallback, useEffect, useState } from "react";

type State<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

/** Loads something once per `key`, with a retry. Results that arrive late are ignored. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const current = `${key}#${attempt}`;
  const [result, setResult] = useState<{ key: string; state: State<T> }>({ key: "", state: { status: "loading" } });

  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setResult({ key: current, state: { status: "ready", data } }),
      (error: Error) => live && setResult({ key: current, state: { status: "error", message: error.message } }),
    );
    return () => { live = false; };
    // `load` is a new function on every render. `key` says when it means something different.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const state: State<T> = result.key === current ? result.state : { status: "loading" };
  return { state, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
