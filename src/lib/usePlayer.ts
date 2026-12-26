import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FlowStep } from "@/lib/flow";
import { buildTimeline, segmentAt, stepStart, timelineLength } from "@/lib/timeline";

const TICK_MS = 200;
/** A longer silence than this means the device slept, not that the tab was in the background. */
const SLEEP_MS = 150_000;

/**
 * Plays a flow against the real clock. Browsers slow timers down in background
 * tabs, so position always comes from the time of day, never from counting ticks.
 */
export function usePlayer(steps: FlowStep[]) {
  const timeline = useMemo(() => buildTimeline(steps), [steps]);
  const total = timelineLength(timeline);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const position = useRef(0);
  /** Seconds actually spent playing, so skipping ahead doesn't count as practice. */
  const practiced = useRef(0);

  const moveTo = useCallback((seconds: number) => {
    position.current = Math.min(total, Math.max(0, seconds));
    setElapsed(position.current);
  }, [total]);

  useEffect(() => {
    if (!playing) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const gap = now - last;
      last = now;
      if (gap > SLEEP_MS || gap < 0) {
        setPlaying(false);
        return;
      }
      const moved = Math.min(gap / 1000, total - position.current);
      practiced.current += moved;
      moveTo(position.current + moved);
      if (position.current >= total) setPlaying(false);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [playing, moveTo, total]);

  const index = segmentAt(timeline, elapsed);
  const segment = index === -1 ? null : timeline[index];
  const stepIndex = segment?.stepIndex ?? steps.length;

  const skip = useCallback((by: 1 | -1) => {
    const now = segmentAt(timeline, position.current);
    const current = now === -1 ? steps.length : timeline[now].stepIndex;
    // Like a music player: back restarts this pose first, then goes to the one before.
    const intoStep = position.current - stepStart(timeline, current);
    const target = by === 1 ? current + 1 : intoStep > 12 || current === 0 ? current : current - 1;
    moveTo(target >= steps.length ? total : stepStart(timeline, target));
  }, [timeline, steps.length, total, moveTo]);

  return {
    elapsed, total, playing, segment, segmentIndex: index, stepIndex,
    finished: total > 0 && elapsed >= total,
    play: useCallback(() => setPlaying(true), []),
    pause: useCallback(() => setPlaying(false), []),
    skip,
    practicedSeconds: () => practiced.current,
  };
}
