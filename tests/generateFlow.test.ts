import { describe, expect, it } from "vitest";
import { AREAS, FOCUSES, LEVELS, PHASES, POSES, getPose, levelRank, type Area } from "@/data/poses";
import { flowSeconds, groupByPhase, parseFlow } from "@/lib/flow";
import { generateFlow } from "@/lib/generateFlow";

const AVOID_SETS: Area[][] = Array.from({ length: 2 ** AREAS.length }, (_, bits) =>
  AREAS.filter((_, i) => bits & (1 << i)));
const MINUTES = [10, 15, 20, 30, 45, 60, 75];

describe("pose library", () => {
  it("has unique ids and names, and a cue for every pose", () => {
    expect(new Set(POSES.map((p) => p.id)).size).toBe(POSES.length);
    expect(new Set(POSES.map((p) => p.name)).size).toBe(POSES.length);
    for (const p of POSES) expect(p.cue.length, p.id).toBeGreaterThan(30);
  });
});

describe("generateFlow", () => {
  for (const level of LEVELS) {
    for (const focus of FOCUSES) {
      it(`${level} / ${focus}: safe, ordered and on time for every length and restriction`, () => {
        for (const minutes of MINUTES) for (const avoid of AVOID_SETS) for (let seed = 1; seed <= 8; seed++) {
          const label = JSON.stringify({ minutes, avoid, seed });
          const { steps } = generateFlow({ minutes, level, focus, avoid }, seed);
          const poses = steps.map((s) => getPose(s.poseId));

          expect(Math.abs(flowSeconds(steps) - minutes * 60), `time ${label}`).toBeLessThanOrEqual(60);
          expect(poses[poses.length - 1].id, label).toBe("savasana");
          expect(poses.filter((p) => p.phase === "rest").length, label).toBe(1);
          expect(poses[0].phase, label).toBe("center");
          expect(steps.length, label).toBeGreaterThanOrEqual(5);

          const ranks = poses.map((p) => PHASES.indexOf(p.phase));
          expect(ranks, `phase order ${label}`).toEqual([...ranks].sort((a, b) => a - b));
          for (const [i, p] of poses.entries()) {
            expect(levelRank(p.level), label).toBeLessThanOrEqual(levelRank(level));
            expect(p.avoid.some((a) => avoid.includes(a)), `${p.id} ${label}`).toBe(false);
            expect(p.id, `repeat ${label}`).not.toBe(poses[i - 1]?.id);
          }
          // Only standing work repeats, and never more than one big inversion.
          const notBuild = poses.filter((p) => p.phase !== "build").map((p) => p.id);
          expect(new Set(notBuild).size, `repeats ${label}`).toBe(notBuild.length);
          expect(notBuild.filter((id) => ["headstand", "handstand", "forearm-stand"].includes(id)).length, label).toBeLessThanOrEqual(1);
          if (focus === "relax" && avoid.length === 0) {
            expect(poses.some((p) => p.id === "plank" || p.level === "advanced"), label).toBe(false);
          }
          for (const s of steps.slice(0, -1)) {
            const { seconds: usual, phase } = getPose(s.poseId);
            const factor = focus === "relax" && (phase === "center" || phase === "cooldown") ? 4 : 1.8;
            expect(s.seconds, label).toBeGreaterThanOrEqual(15);
            expect(s.seconds, label).toBeLessThanOrEqual(usual * factor + 5);
          }
          // Rest should feel like rest, not like leftover time.
          const rest = steps[steps.length - 1].seconds;
          expect(rest, `rest ${label}`).toBeGreaterThanOrEqual(45);
          expect(rest, `rest ${label}`).toBeLessThanOrEqual(minutes * 60 * 0.25);
        }
      });
    }
  }

  it("repeats for the same seed and varies between seeds", () => {
    const options = { minutes: 45, level: "intermediate", focus: "full", avoid: [] } as const;
    const ids = (seed: number) => generateFlow({ ...options, avoid: [] }, seed).steps.map((s) => s.poseId).join();
    expect(ids(7)).toBe(ids(7));
    expect(new Set([1, 2, 3, 4, 5, 6].map(ids)).size).toBeGreaterThan(4);
  });

  it("leans toward the chosen focus", () => {
    const share = (focus: "hips" | "full") => {
      let hits = 0, total = 0;
      for (let seed = 1; seed <= 40; seed++) {
        for (const s of generateFlow({ minutes: 30, level: "intermediate", focus, avoid: [] }, seed).steps) {
          total++;
          if (getPose(s.poseId).focus.includes("hips")) hits++;
        }
      }
      return hits / total;
    };
    expect(share("hips")).toBeGreaterThan(share("full") + 0.1);
  });

  it("fills a long restful class with longer holds, not laps of standing poses", () => {
    const { steps } = generateFlow({ minutes: 75, level: "beginner", focus: "relax", avoid: [...AREAS] }, 11);
    expect(steps.filter((s) => s.poseId === "warrior-2").length).toBeLessThanOrEqual(2);
  });

  it("covers the main phases in an ordinary class", () => {
    const { steps } = generateFlow({ minutes: 30, level: "beginner", focus: "full", avoid: [] }, 3);
    expect(groupByPhase(steps).map((g) => g.phase)).toEqual([...PHASES]);
  });
});

describe("parseFlow", () => {
  it("round-trips a generated flow", () => {
    const flow = generateFlow({ minutes: 20, level: "beginner", focus: "back", avoid: ["knees"] }, 1);
    expect(parseFlow(JSON.parse(JSON.stringify(flow)))).toEqual(flow);
  });

  it("drops unknown poses, clamps holds and rejects junk", () => {
    expect(parseFlow(null)).toBeNull();
    expect(parseFlow({ steps: "no" })).toBeNull();
    const flow = parseFlow({
      name: "x".repeat(500), options: { minutes: 9999, level: "wizard", avoid: ["knees", "soul"] },
      steps: [{ id: "a", poseId: "tree", seconds: 1e9 }, { id: "a", poseId: "tree", seconds: "x" }, { poseId: "nope" }, 4],
    })!;
    expect(flow.name).toHaveLength(80);
    expect(flow.options).toEqual({ minutes: 75, level: "beginner", focus: "full", avoid: ["knees"] });
    expect(flow.steps.map((s) => s.seconds)).toEqual([900, 10]);
    expect(new Set(flow.steps.map((s) => s.id)).size).toBe(2);
  });
});
