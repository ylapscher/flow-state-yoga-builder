import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export type SaveStatus = "saved" | "saving" | "error";

/**
 * Saves the newest value shortly after changes stop. Saves run one at a time,
 * so an older version can never land on top of a newer one.
 */
export function useAutosave<T>(save: (value: T) => Promise<void>, delay = 700) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const pending = useRef<{ value: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const running = useRef<Promise<boolean> | null>(null);
  const saveRef = useRef(save);
  const mounted = useRef(true);
  useEffect(() => { saveRef.current = save; });

  /** Saves anything outstanding now. Resolves to false if it could not. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    running.current ??= (async () => {
      try {
        while (pending.current) {
          const job = pending.current;
          pending.current = null;
          try {
            await saveRef.current(job.value);
          } catch {
            pending.current ??= job;
            if (mounted.current) setStatus("error");
            else toast.error("Your last change to that flow wasn't saved.");
            return false;
          }
        }
        setStatus("saved");
        return true;
      } finally {
        running.current = null;
      }
    })();
    return running.current;
  }, []);

  const queue = useCallback((value: T) => {
    pending.current = { value };
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  }, [flush, delay]);

  useEffect(() => {
    mounted.current = true;
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current || running.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      mounted.current = false;
      window.removeEventListener("beforeunload", warn);
      if (pending.current) void flush();
    };
  }, [flush]);

  return { status, queue, flush };
}
