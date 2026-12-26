import { getPose, type Focus, type Phase, type Pose } from "@/data/poses";
import {
  MAX_HOLD, flowSeconds, makeStep, posesFor, stepSeconds, type Flow, type FlowOptions, type FlowStep,
} from "@/lib/flow";

/** Share of class time given to each phase. */
const SHAPE: Record<Exclude<Phase, "rest">, number> = { center: 0.07, warmup: 0.19, build: 0.36, peak: 0.13, cooldown: 0.25 };
const RESTFUL: typeof SHAPE = { center: 0.1, warmup: 0.27, build: 0.13, peak: 0, cooldown: 0.5 };

const FOCUS_NAMES: Record<Focus, string> = {
  full: "Full-Body Flow",
  hips: "Hip-Opening Flow",
  back: "Happy Back Flow",
  strength: "Strength Flow",
  relax: "Unwind Flow",
};

/** Small seeded random number generator (mulberry32), so a seed always gives the same flow. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weight(pose: Pose, { focus, level }: FlowOptions): number {
  let w = 1;
  if (focus !== "full" && pose.focus.includes(focus)) w *= 5;
  // Lean toward poses that suit the level, without dropping the simpler ones.
  if (pose.level === level) w *= level === "beginner" ? 1 : 2.5;
  return w;
}

function pickOne(pool: Pose[], options: FlowOptions, next: () => number): Pose {
  const weights = pool.map((p) => weight(p, options));
  let roll = next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** Demanding upside-down poses. One per class is plenty. */
const INVERSIONS = new Set(["forearm-stand", "handstand", "headstand"]);

/** Picks different poses until the phase's time is used, then puts them in a sensible order. */
function fillPhase(pool: Pose[], budget: number, options: FlowOptions, next: () => number): FlowStep[] {
  let left = [...pool];
  const chosen: Pose[] = [];
  let spent = 0;
  while (left.length > 0 && budget > 0) {
    const choice = pickOne(left, options, next);
    const cost = stepSeconds({ poseId: choice.id, seconds: choice.seconds });
    // Stop once adding the pose would overshoot by more than it helps.
    if (chosen.length > 0 && spent + cost / 2 > budget) break;
    chosen.push(choice);
    spent += cost;
    left = left.filter((p) => p !== choice && !(INVERSIONS.has(choice.id) && INVERSIONS.has(p.id)));
  }
  return chosen.sort((a, b) => a.order - b.order).map((p) => makeStep(p.id));
}

/** Poses that suit a phase. A restful class skips the effortful ones when it can. */
function candidatesFor(phase: Phase, pool: Pose[], { focus }: FlowOptions): Pose[] {
  const inPhase = pool.filter((p) => p.phase === phase);
  if (focus !== "relax") return inPhase;
  const gentle = inPhase.filter((p) => p.level !== "advanced" && !p.focus.includes("strength"));
  return gentle.length >= 2 ? gentle : inPhase;
}

/** Longest comfortable hold. Restful classes settle into floor poses for much longer. */
function longestHold(poseId: string, focus: Focus): number {
  const { seconds, phase } = getPose(poseId);
  const factor = focus === "relax" && (phase === "center" || phase === "cooldown") ? 4 : 1.8;
  return Math.ceil((seconds * factor) / 5) * 5;
}

/** Stretches or trims holds so the class lands on time. Savasana absorbs the remainder. */
function fitToTime(steps: FlowStep[], target: number, focus: Focus): FlowStep[] {
  const fitted = steps.map((s) => ({ ...s }));
  const body = fitted.slice(0, -1);
  const rest = fitted[fitted.length - 1];
  for (let pass = 0; pass < 12; pass++) {
    const gap = target - flowSeconds(fitted);
    if (Math.abs(gap) < 5) break;
    const held = body.reduce((t, s) => t + s.seconds * (getPose(s.poseId).sided ? 2 : 1), 0);
    const scale = Math.max(0.1, 1 + gap / held);
    for (const step of body) {
      const usual = getPose(step.poseId).seconds;
      const wanted = Math.round((step.seconds * scale) / 5) * 5;
      const shortest = Math.max(15, Math.ceil((usual * 0.55) / 5) * 5);
      step.seconds = Math.min(longestHold(step.poseId, focus), Math.max(shortest, wanted));
    }
  }
  rest.seconds = Math.min(MAX_HOLD, Math.max(45, rest.seconds + target - flowSeconds(fitted)));
  return fitted;
}

export function generateFlow(options: FlowOptions, seed: number): Flow {
  const next = random(seed);
  const target = options.minutes * 60;
  const pool = posesFor(options);
  const shape = options.focus === "relax" ? RESTFUL : SHAPE;
  const restSeconds = Math.round(Math.min(480, Math.max(60, target * (options.focus === "relax" ? 0.12 : 0.08))) / 5) * 5;
  const active = target - restSeconds;

  const steps: FlowStep[] = [];
  let owed = 0;
  let buildEnd = 0;
  for (const phase of ["center", "warmup", "build", "peak", "cooldown"] as const) {
    const candidates = candidatesFor(phase, pool, options);
    // Time a phase could not use rolls into the next one.
    const budget = shape[phase] > 0 ? active * shape[phase] + owed : 0;
    // One settling pose is enough to begin.
    const filled = phase === "center"
      ? [makeStep(pickOne(candidates, options, next).id)]
      : fillPhase(candidates, budget, options, next);
    if (budget > 0) owed = budget - flowSeconds(filled);
    steps.push(...filled);
    if (phase === "build") buildEnd = steps.length;
  }

  // Long classes with few suitable poses repeat the standing work, as a teacher
  // would, rather than going back to the floor and starting over.
  const buildPool = candidatesFor("build", pool, options);
  const isShort = () => options.focus === "relax"
    ? flowSeconds(steps.map((s) => ({ ...s, seconds: longestHold(s.poseId, "relax") }))) < active
    : flowSeconds(steps) < active * 0.8;
  while (isShort()) {
    const missing = active * 0.9 - flowSeconds(steps);
    const round = fillPhase(buildPool, missing, options, next);
    if (round[0]?.poseId === steps[buildEnd - 1]?.poseId) round.shift();
    if (round.length === 0) break;
    steps.splice(buildEnd, 0, ...round);
    buildEnd += round.length;
  }
  steps.push(makeStep("savasana", restSeconds));

  return {
    name: `${options.minutes}-Minute ${FOCUS_NAMES[options.focus]}`,
    description: "",
    options,
    steps: fitToTime(steps, target, options.focus),
  };
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
