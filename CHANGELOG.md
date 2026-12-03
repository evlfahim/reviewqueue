# Changelog

## 0.1.0

Initial release.

- Unified local store (SQLite) merging GitHub PR comments, CI status, Obsidian vault notes and calendar events
- Ranking engine scoring items by urgency, source and age, surfacing one top next-action
- One-click review actions (approve, reply, snooze, dismiss) that clear the queue
- CLI (`reviewqueue list|next|act|seed|sync`) and local web UI (Vite)
- Watch mode: polls sources on a timer and re-ranks
- Framework-free core package (`src/core`) with a pure `rank()` and `review()` API, ready to wrap as an Obsidian / VS Code plugin
- Fixture-based end-to-end tests
