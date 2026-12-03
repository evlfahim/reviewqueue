import type { ActionType } from "../core/types.js";
import { review } from "../core/review.js";
import type { Store } from "../core/store.js";

export const VALID_ACTIONS: readonly ActionType[] = ["approve", "reply", "snooze", "dismiss"];

export interface ApiError { code: string; message: string }
export interface ApiResult { status: number; body: unknown }

export function handleAct(store: Store, body: any): ApiResult {
  const id = body?.id;
  const action = body?.action;
  if (!id || !action) {
    return { status: 400, body: { error: { code: "missing_fields", message: "id and action required" } } };
  }
  if (typeof action !== "string" || !VALID_ACTIONS.includes(action as ActionType)) {
    return { status: 400, body: { error: { code: "unknown_action", message: `Unknown action: ${String(action)}` } } };
  }
  try {
    const res = review(store, String(id), { type: action as ActionType, note: body.note, snoozeUntil: body.snoozeUntil });
    return { status: 200, body: { item: res.item, ranked: res.ranked } };
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    const code = msg.startsWith("Item not found") ? "item_not_found" : msg.startsWith("Item already done") ? "item_done" : "review_failed";
    return { status: 400, body: { error: { code, message: msg } } };
  }
}
