import {
  AREAS, FOCUSES, LEVELS, POSES, getPose, hasPose, levelRank,
  type Area, type Focus, type Level, type Phase, type Pose,
} from "@/data/poses";

/** Time to move into a pose, and to change sides. Counted in every total. */
export const TRANSITION_SECONDS = 8;
export const SWITCH_SECONDS = 5;
export const MIN_HOLD = 10;
export const MAX_HOLD = 900;
export const MAX_STEPS = 120;
export const MAX_NAME = 80;
export const MAX_DESCRIPTION = 500;
export const MAX_NOTE = 300;

export interface FlowOptions {
  minutes: number;
  level: Level;
  focus: Focus;
  avoid: Area[];
}

export interface FlowStep {
  /** Unique within the flow. Used as the drag-and-drop key. */
  id: string;
  poseId: string;
  /** Hold in seconds, per side. */
  seconds: number;
  note: string;
}

export interface Flow {
  name: string;
  description: string;
  options: FlowOptions;
  steps: FlowStep[];
}

export const DEFAULT_OPTIONS: FlowOptions = { minutes: 30, level: "beginner", focus: "full", avoid: [] };

let counter = 0;
export const newStepId = () => `s${Date.now().toString(36)}${(counter++).toString(36)}`;

export function makeStep(poseId: string, seconds = getPose(poseId).seconds): FlowStep {
  return { id: newStepId(), poseId, seconds, note: "" };
}

export function stepSeconds(step: Pick<FlowStep, "poseId" | "seconds">): number {
  return getPose(step.poseId).sided
    ? TRANSITION_SECONDS + step.seconds * 2 + SWITCH_SECONDS
    : TRANSITION_SECONDS + step.seconds;
}

export const flowSeconds = (steps: Pick<FlowStep, "poseId" | "seconds">[]) =>
  steps.reduce((total, step) => total + stepSeconds(step), 0);

export const clampHold = (seconds: number) =>
  Number.isFinite(seconds) ? Math.min(MAX_HOLD, Math.max(MIN_HOLD, Math.round(seconds))) : MIN_HOLD;

/** 95 -> "1:35" */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export const formatMinutes = (seconds: number) => `${Math.max(1, Math.round(seconds / 60))} min`;

/** Consecutive steps that share a phase, for headings in the editor and class sheet. */
export function groupByPhase(steps: FlowStep[]): { phase: Phase; steps: FlowStep[] }[] {
  const groups: { phase: Phase; steps: FlowStep[] }[] = [];
  for (const step of steps) {
    const { phase } = getPose(step.poseId);
    const last = groups[groups.length - 1];
    if (last?.phase === phase) last.steps.push(step);
    else groups.push({ phase, steps: [step] });
  }
  return groups;
}

/** Poses that could stand in for this one, closest match first. */
export function similarPoses(pose: Pose, options: FlowOptions, exclude: ReadonlySet<string>): Pose[] {
  return posesFor(options)
    .filter((p) => p.phase === pose.phase && p.id !== pose.id && !exclude.has(p.id))
    .map((p) => ({
      pose: p,
      score: p.focus.filter((f) => pose.focus.includes(f)).length * 2 - Math.abs(p.order - pose.order),
    }))
    .sort((a, b) => b.score - a.score)
    .map(({ pose }) => pose);
}

/** Every pose allowed by the chosen level and areas to go easy on. */
export function posesFor({ level, avoid }: Pick<FlowOptions, "level" | "avoid">): Pose[] {
  return POSES.filter(
    (p) => levelRank(p.level) <= levelRank(level) && !p.avoid.some((area) => avoid.includes(area)),
  );
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/**
 * Reads a flow from storage, the database or a shared link. Anything
 * unrecognized is dropped rather than trusted.
 */
export function parseFlow(value: unknown): Flow | null {
  if (!isRecord(value) || !Array.isArray(value.steps)) return null;
  const options = isRecord(value.options) ? value.options : {};
  const seen = new Set<string>();
  const steps: FlowStep[] = [];
  for (const raw of value.steps.slice(0, MAX_STEPS)) {
    if (!isRecord(raw) || typeof raw.poseId !== "string" || !hasPose(raw.poseId)) continue;
    let id = text(raw.id, 40);
    if (!id || seen.has(id)) id = newStepId();
    seen.add(id);
    steps.push({ id, poseId: raw.poseId, seconds: clampHold(Number(raw.seconds)), note: text(raw.note, MAX_NOTE) });
  }
  const minutes = Number(options.minutes);
  return {
    name: text(value.name, MAX_NAME),
    description: text(value.description, MAX_DESCRIPTION),
    options: {
      minutes: Number.isFinite(minutes) ? Math.min(75, Math.max(10, Math.round(minutes))) : DEFAULT_OPTIONS.minutes,
      level: oneOf(LEVELS, options.level, "beginner"),
      focus: oneOf(FOCUSES, options.focus, "full"),
      avoid: Array.isArray(options.avoid) ? AREAS.filter((a) => (options.avoid as unknown[]).includes(a)) : [],
    },
    steps,
  };
}
