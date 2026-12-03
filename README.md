# ReviewQueue

A local-first, single-screen review queue that merges PR comments, CI failures, vault notes and calendar events into one ranked next-action list that ends in a single review action.

![Desktop screenshot](docs/screenshots/desktop.png)

![Mobile screenshot](docs/screenshots/mobile.png)

No paid services. Everything runs locally: SQLite storage, plain web UI, TypeScript core.

## Why ReviewQueue?

Dashboards show you everything; ReviewQueue tells you what to do next. It merges four sources into one ranked list and ends in a single review action (approve / reply / snooze / dismiss) that clears the queue.

| Tool | What it does | What's missing |
| --- | --- | --- |
| wxt-dev/queue | API-only queue | No human review flow or ranking |
| roostorg/coop | Heavy moderation platform | Dashboards, but no single-action ending |
| leanprover-community/queueboard-archive | Dashboard-only | No merged sources or action |
| gratipay/project-review | Single-source queue | No cross-source merge |
| **ReviewQueue** | Merged, ranked, action-first | — |

## Features

- Unified local store (SQLite) merging GitHub PR comments, CI status, Obsidian vault notes and calendar events
- Ranking engine scoring items by urgency, source and age, surfacing one top next-action
- One-click review action per item (approve, reply, snooze, dismiss) that clears the queue
- CLI + local web UI (plain web, no paid services)
- Watch mode: polls sources on a timer and re-ranks
- Framework-free core package (`src/core`), so it can be wrapped as an Obsidian / VS Code plugin

## Requirements

- Node.js 20+
- npm

## Install & run

```bash
npm install
npm run build      # compiles src/ -> dist/ (bin + core package)
npm run dev        # starts the web UI on http://localhost:5173 (strictPort: fails fast if 5173 is taken)
```

Seed the queue from the bundled fixtures (or sync live sources):

```bash
npm run cli -- seed        # or, after npm link / npm install -g: reviewqueue seed
```

Then open http://localhost:5173 — you'll see the ranked list with a highlighted "Next" card and one-click Approve / Reply / Snooze / Dismiss buttons. Refresh re-syncs sources; the Watch toggle polls every 5 seconds.

## CLI

```bash
npm run cli -- list                          # ranked queue
npm run cli -- next                          # top next-action only
npm run cli -- act <id> <approve|reply|snooze|dismiss>
npm run cli -- seed                          # load fixtures into the DB
npm run cli -- sync                          # poll sources and upsert
```

Or use the installed `reviewqueue` bin directly (after `npm link` or a global install):

```bash
reviewqueue list
reviewqueue next
reviewqueue act <id> <approve|reply|snooze|dismiss>
reviewqueue seed
reviewqueue sync
```

Flags: `--db <path>` (default `reviewqueue.db`), `--fixtures <dir>` (default `tests/fixtures`).

Example:

```bash
reviewqueue next
reviewqueue act ci-1 approve
```

## Web UI

`npm run dev` serves the Vite app from `web/`. The dev server includes a small `/api` middleware (in `vite.config.ts`) that calls the framework-free core:

- `GET /api/items` — ranked items
- `POST /api/act` — `{ id, action, note?, snoozeUntil? }`. Errors return `{ error: { code, message } }` with codes `missing_fields`, `unknown_action`, `item_not_found`, `item_done`, `review_failed`, `internal_error`.
- `POST /api/sync` / `POST /api/seed` — poll sources, re-rank

Environment: `REVIEWQUEUE_DB` (default `reviewqueue.db`), `REVIEWQUEUE_FIXTURES` (default `tests/fixtures`).

## Architecture

```
src/core/        framework-free TypeScript package (no DOM, no React)
  types.ts       ReviewItem, Source, Action types
  rank.ts        pure rank(): score by urgency/source/age, return top next-action
  store.ts       SQLite store (better-sqlite3): items, actions, sources
  review.ts      review(): apply action, persist, re-rank
  sync.ts        syncSources(): poll sources, upsert, preserve review state
  adapters/      github.ts (PR comments/CI), vault.ts (markdown notes), calendar.ts (.ics)
src/cli/         CLI adapter (thin)
web/             plain web UI (Vite) — thin adapter over the core
tests/           vitest suite incl. fixture-based e2e
```

## Tests

```bash
npm test
```

## Wrapping as an Obsidian / VS Code plugin

The core is framework-free and dependency-light (only `better-sqlite3`), so it can be imported directly:

```ts
import { Store, rank, review, syncSources } from "reviewqueue";
// or: import { Store, rank, review, syncSources } from "reviewqueue/core";

const store = new Store("path/to/queue.db");
const ranked = rank(store.listItems());
review(store, ranked[0].id, { type: "approve" });
```

- **Obsidian plugin**: import the core package in the plugin's `main.ts`, render a sidebar view (`ItemView`) listing the ranked queue with action buttons wired to `review()`. Use `syncSources()` on a timer or on demand.
- **VS Code extension**: import the core in the extension host, expose the ranked queue via a tree view or webview; action buttons call `review()` and refresh the tree.

Both wrappers stay thin — all logic (ranking, persistence, sync) lives in `src/core`.

## License

MIT
