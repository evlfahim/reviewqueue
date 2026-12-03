import { loadGithubFixture } from "./adapters/github.js";
import { vaultItems, vaultSource } from "./adapters/vault.js";
import { calendarItems, calendarSource } from "./adapters/calendar.js";
import type { Store } from "./store.js";
import type { ReviewItem } from "./types.js";

export interface SyncOptions {
  fixturesDir?: string;
  githubPath?: string;
  ciPath?: string;
  vaultPath?: string;
  calendarPath?: string;
}

export interface SyncResult {
  added: number;
  updated: number;
  skipped: number;
  total: number;
}

function collectItems(opts: SyncOptions): { items: ReviewItem[]; sources: { id: string; type: any; label: string }[] } {
  const dir = opts.fixturesDir ?? "tests/fixtures";
  const githubPath = opts.githubPath ?? `${dir}/github.json`;
  const ciPath = opts.ciPath ?? `${dir}/ci.json`;
  const vaultPath = opts.vaultPath ?? `${dir}/vault`;
  const calendarPath = opts.calendarPath ?? `${dir}/calendar.ics`;

  const items: ReviewItem[] = [];
  const sources: { id: string; type: any; label: string }[] = [];

  const gh = loadGithubFixture(githubPath);
  sources.push(gh.source); items.push(...gh.items);
  const ci = loadGithubFixture(ciPath);
  sources.push(ci.source); items.push(...ci.items);
  sources.push(vaultSource(vaultPath)); items.push(...vaultItems(vaultPath));
  sources.push(calendarSource(calendarPath)); items.push(...calendarItems(calendarPath));

  return { items, sources };
}

// Poll sources and upsert items into the store. Existing items keep their review
// state (status/snoozedUntil/actions); only mutable metadata is refreshed for open items.
export function syncSources(store: Store, opts: SyncOptions = {}): SyncResult {
  const { items, sources } = collectItems(opts);
  for (const s of sources) store.addSource(s);
  let added = 0, updated = 0, skipped = 0;
  for (const item of items) {
    const existing = store.getItem(item.id);
    if (!existing) {
      store.addItem(item);
      added++;
      continue;
    }
    if (existing.status !== "open") { skipped++; continue; }
    const changed =
      existing.title !== item.title ||
      existing.body !== item.body ||
      existing.urgency !== item.urgency ||
      existing.dueAt !== item.dueAt;
    if (changed) {
      store.updateItem(item.id, { title: item.title, body: item.body, urgency: item.urgency, dueAt: item.dueAt });
      updated++;
    } else skipped++;
  }
  return { added, updated, skipped, total: store.listItems().length };
}
