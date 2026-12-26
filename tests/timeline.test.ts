import { expect, it } from "vitest";
import { flowSeconds, makeStep } from "@/lib/flow";
import { buildTimeline, segmentAt, stepStart, timelineLength } from "@/lib/timeline";

const steps = [makeStep("mountain", 30), makeStep("tree", 40), makeStep("savasana", 60)];
const timeline = buildTimeline(steps);

it("is exactly as long as the flow says it is", () => {
  expect(timelineLength(timeline)).toBe(flowSeconds(steps));
});

it("holds a two-sided pose on both sides with a switch between", () => {
  expect(timeline.filter((s) => s.stepIndex === 1).map((s) => [s.kind, s.side])).toEqual([
    ["move", 1], ["hold", 1], ["switch", 2], ["hold", 2],
  ]);
});

it("finds the right segment, even after a long gap", () => {
  expect(segmentAt(timeline, 0)).toBe(0);
  expect(timeline[segmentAt(timeline, stepStart(timeline, 2))].stepIndex).toBe(2);
  expect(segmentAt(timeline, timelineLength(timeline))).toBe(-1);
  expect(segmentAt([], 0)).toBe(-1);
});
