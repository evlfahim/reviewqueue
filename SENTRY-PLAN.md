# ReviewQueue

> A local-first, single-screen review queue that merges PR comments, CI failures, vault notes and calendar events into one ranked next-action list that ends in a single review action.

Task: ReviewQueue: local-first review queue that merges PR comments, CI failures, vault notes and calendar into a ranked next-action list; better than dashboards by ending in one review action, later an Obsidian/VS Code plugin #productivity #obsidian #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- wxt-dev/queue: API-only, no human review flow or ranking
- roostorg/coop: heavy moderation platform with dashboards but no single-action ending
- leanprover-community/queueboard-archive: dashboard-only, no merged sources or action
- gratipay/project-review: single-source queue, no cross-source merge

## Features
- Unified local store (SQLite/JSON) merging GitHub PR comments, CI status, Obsidian vault notes and calendar events
- Ranking engine scoring items by urgency, source and age, surfacing one top next-action
- One-click review action per item (approve, reply, snooze, dismiss) that clears the queue
- CLI + local web UI (plain web, no paid services)
- Watch mode: polls sources on a timer and re-ranks
- Core logic in a framework-free TypeScript package, UI separate, so it can be wrapped as an Obsidian/VS Code plugin

## Stack
TypeScript/Node (core) + plain web UI (Vite) + SQLite (better-sqlite3), no paid services

## Becoming a plugin
Core logic lives in a framework-free TS package (src/core) with a pure rank() and review() API; the web UI and CLI are thin adapters. Wrap as an Obsidian plugin by importing the core package and rendering a sidebar view, or as a VS Code extension by exposing the same core via a webview/tree view.

## Steps
- [x] 1. Scaffold project: npm init, install typescript, vitest, better-sqlite3, tsx; add test script
- [x] 2. Write core types (ReviewItem, Source, Action) and a failing test for rank()
- [x] 3. Implement rank(): score items by urgency/source/age, return top next-action; make tests pass
- [x] 4. Implement local store: SQLite schema for items, actions, sources; add add/list/update functions with tests
- [x] 5. Implement source adapters: GitHub PR comments/CI (via gh CLI or local JSON fixtures), vault notes (scan markdown files), calendar (parse local .ics)
- [x] 6. Implement review(): apply an action (approve/reply/snooze/dismiss), persist, re-rank; test the full flow
- [x] 7. Build CLI: reviewqueue list, reviewqueue next, reviewqueue act <id> <action>; verify with fixtures
- [x] 8. Build web UI: Vite page showing ranked list with one-click action buttons calling the core API
- [x] 9. Add watch mode: poll sources on interval, re-rank, refresh UI
- [x] 10. Add fixture-based end-to-end test: seed fixtures, run list, assert top item and action flow
- [x] 11. Write README: how to run (npm install, npm run dev), how to use CLI/UI, and how to wrap as Obsidian/VS Code plugin (import core package, render sidebar/webview)
- [ ] 12. Catch unknown-id errors in CLI act and print a clean message with exit 1 instead of a stack trace
- [ ] 13. Fix the reviewqueue bin entry (build/compile or use tsx shebang) so the installed bin runs, and align README examples
- [ ] 14. Pin/document the dev server port and silence or fix extensionless-import warnings in vite.config.ts
- [ ] 15. Return structured validation errors (code/message) from POST /api/act for unknown actions
