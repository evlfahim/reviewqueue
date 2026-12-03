import { test, expect, beforeEach } from "vitest";
import { Store } from "../src/core/store.js";
import { review } from "../src/core/review.js";
import type { ReviewItem } from "../src/core/types.js";

const now = new Date("2026-12-03T12:00:00Z");
const item = (over: Partial<ReviewItem>): ReviewItem => ({
  id: "i1", sourceId: "s", sourceType: "ci", title: "t",
  urgency: "high", createdAt: "2026-12-03T10:00:00Z", status: "open",
  ...over,
});

let store: Store;
beforeEach(() => { store = new Store(":memory:"); });

test("approve marks item done, records action, re-ranks", () => {
  store.addItem(item({ id: "a" }));
  store.addItem(item({ id: "b", urgency: "low" }));
  const res = review(store, "a", { type: "approve", note: "ok" }, now);
  expect(res.item.status).toBe("done");
  expect(res.action.type).toBe("approve");
  expect(res.action.note).toBe("ok");
  expect(store.listActions("a")).toHaveLength(1);
  expect(res.ranked.map(i => i.id)).toEqual(["b"]);
});

test("snooze sets snoozedUntil and excludes item from ranked list", () => {
  store.addItem(item({ id: "s" }));
  const res = review(store, "s", { type: "snooze", snoozeUntil: "2026-12-10T00:00:00Z" }, now);
  expect(res.item.status).toBe("snoozed");
  expect(res.item.snoozedUntil).toBe("2026-12-10T00:00:00Z");
  expect(res.ranked).toHaveLength(0);
});

test("snooze defaults to +24h", () => {
  store.addItem(item({ id: "s" }));
  const res = review(store, "s", { type: "snooze" }, now);
  expect(res.item.snoozedUntil).toBe("2026-12-04T12:00:00.000Z");
});

test("reply keeps item open and records action", () => {
  store.addItem(item({ id: "r" }));
  const res = review(store, "r", { type: "reply", note: "on it" }, now);
  expect(res.item.status).toBe("open");
  expect(res.ranked.map(i => i.id)).toEqual(["r"]);
  expect(store.listActions("r")[0].type).toBe("reply");
});

test("dismiss marks done; done item cannot be re-reviewed", () => {
  store.addItem(item({ id: "d" }));
  review(store, "d", { type: "dismiss" }, now);
  expect(store.getItem("d")!.status).toBe("done");
  expect(() => review(store, "d", { type: "approve" }, now)).toThrow(/already done/);
});

test("unknown item throws", () => {
  expect(() => review(store, "nope", { type: "approve" }, now)).toThrow(/not found/);
});
