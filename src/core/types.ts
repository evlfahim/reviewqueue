export type SourceType = "github-pr" | "ci" | "vault" | "calendar";

export interface Source {
  id: string;
  type: SourceType;
  label: string;
}

export type Urgency = "critical" | "high" | "medium" | "low";

export interface ReviewItem {
  id: string;
  sourceId: string;
  sourceType: SourceType;
  title: string;
  body?: string;
  urgency: Urgency;
  createdAt: string; // ISO timestamp
  dueAt?: string; // ISO timestamp
  status: "open" | "snoozed" | "done";
  snoozedUntil?: string;
  meta?: Record<string, unknown>;
}

export type ActionType = "approve" | "reply" | "snooze" | "dismiss";

export interface ReviewAction {
  id: string;
  itemId: string;
  type: ActionType;
  note?: string;
  snoozeUntil?: string;
  createdAt: string;
}

export interface RankedItem extends ReviewItem {
  score: number;
}
