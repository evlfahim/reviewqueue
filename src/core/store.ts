import Database from "better-sqlite3";
import type { ReviewItem, ReviewAction, Source, SourceType, Urgency, ActionType } from "./types.js";

export class Store {
  private db: Database.Database;

  constructor(path = ":memory:") {
    this.db = new Database(path);
    this.db.pragma("journal_mode = WAL");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sources (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        label TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY,
        sourceId TEXT NOT NULL,
        sourceType TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT,
        urgency TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        dueAt TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        snoozedUntil TEXT,
        meta TEXT
      );
      CREATE TABLE IF NOT EXISTS actions (
        id TEXT PRIMARY KEY,
        itemId TEXT NOT NULL,
        type TEXT NOT NULL,
        note TEXT,
        snoozeUntil TEXT,
        createdAt TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
      CREATE INDEX IF NOT EXISTS idx_actions_item ON actions(itemId);
    `);
  }

  close() {
    this.db.close();
  }

  addSource(source: Source) {
    this.db.prepare("INSERT OR REPLACE INTO sources (id, type, label) VALUES (?, ?, ?)")
      .run(source.id, source.type, source.label);
  }

  listSources(): Source[] {
    return this.db.prepare("SELECT id, type, label FROM sources").all() as Source[];
  }

  addItem(item: ReviewItem) {
    this.db.prepare(`INSERT INTO items (id, sourceId, sourceType, title, body, urgency, createdAt, dueAt, status, snoozedUntil, meta)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(item.id, item.sourceId, item.sourceType, item.title, item.body ?? null, item.urgency,
        item.createdAt, item.dueAt ?? null, item.status, item.snoozedUntil ?? null,
        item.meta ? JSON.stringify(item.meta) : null);
  }

  getItem(id: string): ReviewItem | undefined {
    const row = this.db.prepare("SELECT * FROM items WHERE id = ?").get(id) as any;
    return row ? this.rowToItem(row) : undefined;
  }

  listItems(filter?: { status?: ReviewItem["status"]; sourceType?: SourceType }): ReviewItem[] {
    let sql = "SELECT * FROM items";
    const clauses: string[] = [];
    const params: any[] = [];
    if (filter?.status) { clauses.push("status = ?"); params.push(filter.status); }
    if (filter?.sourceType) { clauses.push("sourceType = ?"); params.push(filter.sourceType); }
    if (clauses.length) sql += " WHERE " + clauses.join(" AND ");
    sql += " ORDER BY createdAt DESC";
    const rows = this.db.prepare(sql).all(...params) as any[];
    return rows.map((r) => this.rowToItem(r));
  }

  updateItem(id: string, patch: Partial<Omit<ReviewItem, "id">>) {
    const existing = this.getItem(id);
    if (!existing) throw new Error(`Item not found: ${id}`);
    const merged = { ...existing, ...patch };
    this.db.prepare(`UPDATE items SET sourceId=?, sourceType=?, title=?, body=?, urgency=?, createdAt=?, dueAt=?, status=?, snoozedUntil=?, meta=? WHERE id=?`)
      .run(merged.sourceId, merged.sourceType, merged.title, merged.body ?? null, merged.urgency,
        merged.createdAt, merged.dueAt ?? null, merged.status, merged.snoozedUntil ?? null,
        merged.meta ? JSON.stringify(merged.meta) : null, id);
    return this.getItem(id)!;
  }

  addAction(action: ReviewAction) {
    this.db.prepare("INSERT INTO actions (id, itemId, type, note, snoozeUntil, createdAt) VALUES (?, ?, ?, ?, ?, ?)")
      .run(action.id, action.itemId, action.type, action.note ?? null, action.snoozeUntil ?? null, action.createdAt);
  }

  listActions(itemId?: string): ReviewAction[] {
    const rows = itemId
      ? this.db.prepare("SELECT * FROM actions WHERE itemId = ? ORDER BY createdAt ASC").all(itemId)
      : this.db.prepare("SELECT * FROM actions ORDER BY createdAt ASC").all();
    return (rows as any[]).map((r) => ({
      id: r.id, itemId: r.itemId, type: r.type as ActionType, note: r.note ?? undefined,
      snoozeUntil: r.snoozeUntil ?? undefined, createdAt: r.createdAt,
    }));
  }

  private rowToItem(r: any): ReviewItem {
    return {
      id: r.id, sourceId: r.sourceId, sourceType: r.sourceType as SourceType,
      title: r.title, body: r.body ?? undefined, urgency: r.urgency as Urgency,
      createdAt: r.createdAt, dueAt: r.dueAt ?? undefined, status: r.status,
      snoozedUntil: r.snoozedUntil ?? undefined,
      meta: r.meta ? JSON.parse(r.meta) : undefined,
    };
  }
}
