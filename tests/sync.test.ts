import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store, syncSources, rank } from "../src/core/index.js";

let dir: string;
let db: string;

function seedFixtures(dir: string) {
  mkdirSync(join(dir, "vault"), { recursive: true });
  writeFileSync(join(dir, "github.json"), JSON.stringify({
    sourceId: "gh-repo", sourceLabel: "Repo PRs", sourceType: "github-pr",
    items: [{ id: "pr-1", title: "Review PR #1", urgency: "high", createdAt: "2026-12-03T08:00:00Z" }],
  }));
  writeFileSync(join(dir, "ci.json"), JSON.stringify({
    sourceId: "ci", sourceLabel: "CI", sourceType: "ci",
    items: [{ id: "ci-1", title: "Build failed", urgency: "critical", createdAt: "2026-12-03T09:00:00Z" }],
  }));
  writeFileSync(join(dir, "vault", "note.md"), "---\ntags: review\ntitle: Note\ncreated: 2026-12-03T10:00:00Z\n---\nbody\n");
  writeFileSync(join(dir, "calendar.ics"), "BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID: cal-1\nSUMMARY: Meeting\nDTSTART:20261204T100000Z\nEND:VEVENT\nEND:VCALENDAR\n");
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "rq-sync-"));
  db = join(dir, "test.db");
  seedFixtures(dir);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("syncSources", () => {
  it("adds items from all sources", () => {
    const store = new Store(db);
    const r = syncSources(store, { fixturesDir: dir });
    expect(r.added).toBe(4);
    expect(store.listItems()).toHaveLength(4);
    store.close();
  });

  it("is idempotent and preserves review state", () => {
    const store = new Store(db);
    syncSources(store, { fixturesDir: dir });
    store.updateItem("pr-1", { status: "done" });
    const r = syncSources(store, { fixturesDir: dir });
    expect(r.added).toBe(0);
    expect(store.getItem("pr-1")!.status).toBe("done");
    store.close();
  });

  it("updates mutable fields of open items", () => {
    const store = new Store(db);
    syncSources(store, { fixturesDir: dir });
    writeFileSync(join(dir, "github.json"), JSON.stringify({
      sourceId: "gh-repo", sourceType: "github-pr",
      items: [{ id: "pr-1", title: "Review PR #1 (updated)", urgency: "critical", createdAt: "2026-12-03T08:00:00Z" }],
    }));
    const r = syncSources(store, { fixturesDir: dir });
    expect(r.updated).toBe(1);
    expect(store.getItem("pr-1")!.title).toContain("updated");
    expect(store.getItem("pr-1")!.urgency).toBe("critical");
    store.close();
  });

  it("ranked output reflects synced items", () => {
    const store = new Store(db);
    syncSources(store, { fixturesDir: dir });
    const ranked = rank(store.listItems());
    expect(ranked[0].sourceType).toBe("ci");
    store.close();
  });
});
