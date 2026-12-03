import type { ReviewItem, RankedItem, Urgency, SourceType } from "./types.js";

const URGENCY_WEIGHT: Record<Urgency, number> = {
  critical: 100,
  high: 60,
  medium: 30,
  low: 10,
};

const SOURCE_WEIGHT: Record<SourceType, number> = {
  ci: 20,
  "github-pr": 15,
  calendar: 10,
  vault: 5,
};

function ageHours(createdAt: string, now: Date): number {
  const t = Date.parse(createdAt);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, (now.getTime() - t) / 3_600_000);
}

function scoreItem(item: ReviewItem, now: Date): number {
  const age = ageHours(item.createdAt, now);
  // age bonus: newer = higher, decays over 72h
  const ageBonus = Math.max(0, 30 - age * 0.5);
  // due-soon bonus
  let dueBonus = 0;
  if (item.dueAt) {
    const due = Date.parse(item.dueAt);
    if (!Number.isNaN(due)) {
      const hoursToDue = (due - now.getTime()) / 3_600_000;
      if (hoursToDue <= 0) dueBonus = 25;
      else if (hoursToDue < 24) dueBonus = 20;
      else if (hoursToDue < 72) dueBonus = 10;
    }
  }
  return (
    URGENCY_WEIGHT[item.urgency] +
    SOURCE_WEIGHT[item.sourceType] +
    ageBonus +
    dueBonus
  );
}

export function rank(items: ReviewItem[], now: Date = new Date()): RankedItem[] {
  const nowMs = now.getTime();
  return items
    .filter((i) => {
      if (i.status === "done") return false;
      if (i.status === "snoozed") {
        if (!i.snoozedUntil) return false;
        return Date.parse(i.snoozedUntil) <= nowMs;
      }
      return true;
    })
    .map((i) => ({ ...i, score: scoreItem(i, now) }))
    .sort((a, b) => b.score - a.score);
}
