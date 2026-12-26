import { getPose } from "@/data/poses";
import { SWITCH_SECONDS, TRANSITION_SECONDS, type FlowStep } from "@/lib/flow";

export interface Segment {
  stepIndex: number;
  /** "move": getting into the pose. "switch": changing sides. "hold": in the pose. */
  kind: "move" | "hold" | "switch";
  side: 1 | 2 | null;
  start: number;
  end: number;
}

/** Lays a flow out along a clock, so the player only has to ask "where are we at N seconds?" */
export function buildTimeline(steps: FlowStep[]): Segment[] {
  const segments: Segment[] = [];
  let at = 0;
  const add = (stepIndex: number, kind: Segment["kind"], side: Segment["side"], seconds: number) => {
    segments.push({ stepIndex, kind, side, start: at, end: at + seconds });
    at += seconds;
  };
  steps.forEach((step, i) => {
    const { sided } = getPose(step.poseId);
    add(i, "move", sided ? 1 : null, TRANSITION_SECONDS);
    add(i, "hold", sided ? 1 : null, step.seconds);
    if (sided) {
      add(i, "switch", 2, SWITCH_SECONDS);
      add(i, "hold", 2, step.seconds);
    }
  });
  return segments;
}

export const timelineLength = (timeline: Segment[]) => timeline[timeline.length - 1]?.end ?? 0;

/** Index of the segment playing at `elapsed`, or -1 once the flow is over. */
export const segmentAt = (timeline: Segment[], elapsed: number) =>
  timeline.findIndex((s) => elapsed < s.end);

export const stepStart = (timeline: Segment[], stepIndex: number) =>
  timeline.find((s) => s.stepIndex === stepIndex)?.start ?? 0;
