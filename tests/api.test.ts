import { test, expect } from "vitest";
import { Store } from "../src/core/store.js";
import { handleAct } from "../src/server/api.js";
import type { ReviewItem } from "../src/core/types.js";

function seed() {
  const store = new Store(":memory:");
  const item: ReviewItem = { id: "i1", sourceId: "s1", sourceType: "github-pr", title: "t", urgency: "high", createdAt: new Date().toISOString(), status: "open" };
  store.addItem(item);
  return store;
}

test("unknown action returns structured error", () => {
  const store = seed();
  const r = handleAct(store, { id: "i1", action: "bogus" });
  expect(r.status).toBe(400);
  expect((r.body as any).error.code).toBe("unknown_action");
  expect((r.body as any).error.message).toContain("bogus");
  store.close();
});

test("missing fields returns structured error", () => {
  const store = seed();
  const r = handleAct(store, {});
  expect(r.status).toBe(400);
  expect((r.body as any).error.code).toBe("missing_fields");
  store.close();
});

test("unknown id returns structured error", () => {
  const store = seed();
  const r = handleAct(store, { id: "nope", action: "approve" });
  expect(r.status).toBe(400);
  expect((r.body as any).error.code).toBe("item_not_found");
  store.close();
});

test("valid action returns 200", () => {
  const store = seed();
  const r = handleAct(store, { id: "i1", action: "approve" });
  expect(r.status).toBe(200);
  expect((r.body as any).item.status).toBe("done");
  store.close();
});
