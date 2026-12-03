import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store, syncSources, rank, review } from "../src/core/index.js";

let dir: string;
let dbPath: string;
let store: Store;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "rq-e2e-"));
  dbPath = join(dir, "e2e.db");
  store = new Store(dbPath);
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("fixture-based end-to-end", () => {
  it("seeds fixtures, ranks, and applies the full action flow", () => {
    // 1. Seed from fixtures
    const sync = syncSources(store, { fixturesDir: "tests/fixtures" });
    expect(sync.added).toBe(7);
    expect(store.listItems()).toHaveLength(7);

    // 2. Ranked list: top item is the critical CI failure
    const ranked = rank(store.listItems());
    expect(ranked[0].id).toBe("ci-1");
    expect(ranked[0].sourceType).toBe("ci");
    expect(ranked.map((i) => i.id)).toContain("pr-1");

    // 3. Approve the top item -> it leaves the queue, next item surfaces
    const approved = review(store, "ci-1", { type: "approve" });
    expect(approved.item.status).toBe("done");
    const afterApprove = rank(store.listItems());
    expect(afterApprove.map((i) => i.id)).not.toContain("ci-1");
    expect(afterApprove[0].id).not.toBe("ci-1");

    // 4. Snooze the new top item -> it leaves the ranked list (future snooze)
    const top = afterApprove[0];
    const snoozed = review(store, top.id, { type: "snooze", snoozeUntil: new Date(Date.now() + 24 * 3600_000).toISOString() });
    expect(snoozed.item.status).toBe("snoozed");
    const afterSnooze = rank(store.listItems());
    expect(afterSnooze.map((i) => i.id)).not.toContain(top.id);

    // 5. Dismiss another item -> done and gone
    const target = rank(store.listItems())[0];
    review(store, target.id, { type: "dismiss" });
    expect(store.getItem(target.id)!.status).toBe("done");

    // 6. Reply keeps the item open
    const open = rank(store.listItems())[0];
    const replied = review(store, open.id, { type: "reply", note: "on it" });
    expect(replied.item.status).toBe("open");
    expect(replied.action.type).toBe("reply");

    // 7. Actions are recorded
    const actions = store.listActions("ci-1");
    expect(actions.some((a) => a.type === "approve")).toBe(true);
    expect(store.getItem("ci-1")!.status).toBe("done");
  });

  it("is idempotent: re-syncing fixtures does not duplicate items", () => {
    syncSources(store, { fixturesDir: "tests/fixtures" });
    const second = syncSources(store, { fixturesDir: "tests/fixtures" });
    expect(second.added).toBe(0);
    expect(store.listItems()).toHaveLength(7);
  });
});
