import type { Area, Focus, Level } from "@/data/poses";

export const LEVEL_LABELS: Record<Level, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
export const FOCUS_LABELS: Record<Focus, string> = {
  full: "Full body", hips: "Hips", back: "Back", strength: "Strength", relax: "Relax",
};
export const AREA_LABELS: Record<Area, string> = { knees: "Knees", wrists: "Wrists", back: "Lower back", neck: "Neck" };
