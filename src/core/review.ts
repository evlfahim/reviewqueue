import { randomUUID } from "node:crypto";
import type { ActionType, ReviewAction, ReviewItem, RankedItem } from "./types.js";
import { rank } from "./rank.js";
import type { Store } from "./store.js";

export interface ReviewInput {
  type: ActionType;
  note?: string;
  snoozeUntil?: string; // ISO; required-ish for snooze (defaults to +24h)
}

export interface ReviewResult {
  item: ReviewItem;
  action: ReviewAction;
  ranked: RankedItem[];
}

export function review(store: Store, itemId: string, input: ReviewInput, now: Date = new Date()): ReviewResult {
  const item = store.getItem(itemId);
  if (!item) throw new Error(`Item not found: ${itemId}`);
  if (item.status === "done") throw new Error(`Item already done: ${itemId}`);

  const createdAt = now.toISOString();
  let snoozeUntil: string | undefined;
  let patch: Partial<Omit<ReviewItem, "id">>;

  switch (input.type) {
    case "approve":
    case "dismiss":
      patch = { status: "done", snoozedUntil: undefined };
      break;
    case "snooze":
      snoozeUntil = input.snoozeUntil ?? new Date(now.getTime() + 24 * 3_600_000).toISOString();
      patch = { status: "snoozed", snoozedUntil: snoozeUntil };
      break;
    case "reply":
      patch = { status: item.status === "snoozed" ? "snoozed" : "open" };
      break;
    default:
      throw new Error(`Unknown action type: ${input.type}`);
  }

  const action: ReviewAction = {
    id: randomUUID(),
    itemId,
    type: input.type,
    note: input.note,
    snoozeUntil,
    createdAt,
  };
  store.addAction(action);
  const updated = store.updateItem(itemId, patch);
  const ranked = rank(store.listItems(), now);
  return { item: updated, action, ranked };
}
