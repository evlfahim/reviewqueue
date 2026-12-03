import { test, expect } from "vitest";
import { rank } from "../src/core/rank.js";
import type { ReviewItem } from "../src/core/types.js";

const now = new Date("2026-12-03T12:00:00Z");
const item = (over: Partial<ReviewItem>): ReviewItem => ({
  id: "x", sourceId: "s", sourceType: "ci", title: "t",
  urgency: "medium", createdAt: "2026-12-03T10:00:00Z", status: "open",
  ...over,
});

test("ranks critical recent items above low stale ones", () => {
  const items = [
    item({ id: "low-stale", urgency: "low", createdAt: "2026-11-01T00:00:00Z" }),
    item({ id: "crit-new", urgency: "critical", createdAt: "2026-12-03T11:00:00Z" }),
  ];
  const out = rank(items, now);
  expect(out[0].id).toBe("crit-new");
  expect(out[0].score).toBeGreaterThan(out[1].score);
});

test("excludes done items and snoozed items not yet due", () => {
  const items = [
    item({ id: "done", status: "done" }),
    item({ id: "snoozed", status: "snoozed", snoozedUntil: "2026-12-10T00:00:00Z" }),
    item({ id: "open" }),
  ];
  const out = rank(items, now);
  expect(out.map(i => i.id)).toEqual(["open"]);
});

test("snoozed item due again is included", () => {
  const items = [item({ id: "s", status: "snoozed", snoozedUntil: "2026-12-01T00:00:00Z" })];
  expect(rank(items, now).map(i => i.id)).toEqual(["s"]);
});
