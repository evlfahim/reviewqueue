#!/usr/bin/env node
import { parseArgs } from "node:util";
import { Store, rank, review, loadGithubFixture, vaultItems, calendarItems, githubSource, vaultSource, calendarSource } from "../core/index";
import type { ActionType } from "../core/types";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    db: { type: "string", default: "reviewqueue.db" },
    fixtures: { type: "string", default: "tests/fixtures" },
  },
  allowPositionals: true,
});

const dbPath = values.db!;
const cmd = positionals[0];
const store = new Store(dbPath);

function fmt(item: any): string {
  return `[${item.score?.toFixed(1) ?? "-"}] ${item.id} (${item.sourceType}) ${item.title} [${item.urgency}]${item.status !== "open" ? ` (${item.status})` : ""}`;
}

function cmdList() {
  const ranked = rank(store.listItems());
  if (!ranked.length) { console.log("Queue is empty."); return; }
  for (const item of ranked) console.log(fmt(item));
}

function cmdNext() {
  const ranked = rank(store.listItems());
  if (!ranked.length) { console.log("Queue is empty."); return; }
  console.log(fmt(ranked[0]));
}

function cmdAct(id: string, action: string) {
  if (!id || !action) { console.error("Usage: reviewqueue act <id> <approve|reply|snooze|dismiss>"); process.exit(1); }
  const valid: ActionType[] = ["approve", "reply", "snooze", "dismiss"];
  if (!valid.includes(action as ActionType)) { console.error(`Unknown action: ${action}`); process.exit(1); }
  const res = review(store, id, { type: action as ActionType });
  console.log(`${action}: ${res.item.id} -> ${res.item.status}`);
}

function cmdSeed() {
  const dir = values.fixtures!;
  const gh = loadGithubFixture(`${dir}/github.json`);
  const ci = loadGithubFixture(`${dir}/ci.json`);
  store.addSource(gh.source); store.addSource(ci.source);
  for (const i of [...gh.items, ...ci.items]) { try { store.addItem(i); } catch { /* exists */ } }
  const vSource = vaultSource(`${dir}/vault`);
  store.addSource(vSource);
  for (const i of vaultItems(`${dir}/vault`)) { try { store.addItem(i); } catch { /* exists */ } }
  const cSource = calendarSource(`${dir}/calendar.ics`);
  store.addSource(cSource);
  for (const i of calendarItems(`${dir}/calendar.ics`)) { try { store.addItem(i); } catch { /* exists */ } }
  console.log(`Seeded from ${dir}: ${store.listItems().length} items`);
}

switch (cmd) {
  case "list": cmdList(); break;
  case "next": cmdNext(); break;
  case "act": cmdAct(positionals[1], positionals[2]); break;
  case "seed": cmdSeed(); break;
  default:
    console.log("Usage: reviewqueue <list|next|act <id> <action>|seed> [--db path] [--fixtures dir]");
    process.exit(cmd ? 1 : 0);
}
store.close();
