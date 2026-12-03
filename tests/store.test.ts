import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Store } from "../src/core/store.js";
import type { ReviewItem } from "../src/core/types.js";

const item = (over: Partial<ReviewItem> = {}): ReviewItem => ({
  id: "i1", sourceId: "s1", sourceType: "ci", title: "Build failed",
  urgency: "high", createdAt: "2026-12-03T00:00:00Z", status: "open", ...over,
});

describe("Store", () => {
  let store: Store;
  beforeEach(() => { store = new Store(":memory:"); });
  afterEach(() => { store.close(); });

  it("adds and lists sources", () => {
    store.addSource({ id: "s1", type: "ci", label: "CI" });
    expect(store.listSources()).toEqual([{ id: "s1", type: "ci", label: "CI" }]);
  });

  it("adds and gets an item with meta round-trip", () => {
    store.addItem(item({ meta: { pr: 42 } }));
    const got = store.getItem("i1");
    expect(got?.title).toBe("Build failed");
    expect(got?.meta).toEqual({ pr: 42 });
  });

  it("lists items with status filter", () => {
    store.addItem(item({ id: "a" }));
    store.addItem(item({ id: "b", status: "done" }));
    expect(store.listItems({ status: "open" }).map((i) => i.id)).toEqual(["a"]);
    expect(store.listItems()).toHaveLength(2);
  });

  it("updates an item", () => {
    store.addItem(item());
    const updated = store.updateItem("i1", { status: "done", title: "Fixed" });
    expect(updated.status).toBe("done");
    expect(updated.title).toBe("Fixed");
    expect(store.getItem("i1")?.status).toBe("done");
  });

  it("throws on updating missing item", () => {
    expect(() => store.updateItem("nope", { status: "done" })).toThrow();
  });

  it("adds and lists actions per item", () => {
    store.addItem(item());
    store.addAction({ id: "a1", itemId: "i1", type: "approve", createdAt: "2026-12-03T01:00:00Z" });
    store.addAction({ id: "a2", itemId: "i1", type: "snooze", snoozeUntil: "2026-12-04T00:00:00Z", createdAt: "2026-12-03T02:00:00Z" });
    const actions = store.listActions("i1");
    expect(actions).toHaveLength(2);
    expect(actions[1].snoozeUntil).toBe("2026-12-04T00:00:00Z");
  });
});
