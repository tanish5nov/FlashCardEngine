import { clamp } from "@/lib/utils";

export type Grade = "again" | "hard" | "good" | "easy";
export type ReviewStatus = "new" | "learning" | "mastered" | "struggling";

export type ReviewStateInput = {
  easinessFactor: number;
  intervalDays: number;
  repetitionCount: number;
  lapses: number;
};

export function nextReviewState(
  current: ReviewStateInput,
  grade: Grade,
): ReviewStateInput & { dueAt: Date; status: ReviewStatus } {
  const now = new Date();

  if (grade === "again") {
    return {
      easinessFactor: clamp(current.easinessFactor - 0.2, 1.3, 2.7),
      intervalDays: 1,
      repetitionCount: 0,
      lapses: current.lapses + 1,
      dueAt: addDays(now, 1),
      status: "struggling",
    };
  }

  if (grade === "hard") {
    const interval = Math.max(1, Math.round((current.intervalDays || 1) * 1.2));
    return {
      easinessFactor: clamp(current.easinessFactor - 0.05, 1.3, 2.7),
      intervalDays: interval,
      repetitionCount: current.repetitionCount + 1,
      lapses: current.lapses,
      dueAt: addDays(now, interval),
      status: interval >= 7 ? "mastered" : "learning",
    };
  }

  if (grade === "easy") {
    const factor = clamp(current.easinessFactor + 0.15, 1.3, 2.7);
    const baseInterval = current.intervalDays <= 1 ? 4 : current.intervalDays;
    const interval = Math.max(3, Math.round(baseInterval * factor * 1.15));
    return {
      easinessFactor: factor,
      intervalDays: interval,
      repetitionCount: current.repetitionCount + 1,
      lapses: current.lapses,
      dueAt: addDays(now, interval),
      status: interval >= 7 ? "mastered" : "learning",
    };
  }

  const factor = clamp(current.easinessFactor + 0.03, 1.3, 2.7);
  let interval = 1;

  if (current.repetitionCount === 0) {
    interval = 2;
  } else if (current.repetitionCount === 1) {
    interval = 4;
  } else {
    interval = Math.max(3, Math.round(current.intervalDays * factor));
  }

  return {
    easinessFactor: factor,
    intervalDays: interval,
    repetitionCount: current.repetitionCount + 1,
    lapses: current.lapses,
    dueAt: addDays(now, interval),
    status: interval >= 7 ? "mastered" : "learning",
  };
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}
