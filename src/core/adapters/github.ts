import { readFileSync } from "node:fs";
import type { ReviewItem, Source } from "../types.js";

// GitHub PR comments/CI via local JSON fixtures (or gh CLI output saved to a file).
// Fixture shape: { sourceId, sourceLabel, items: [{ id, title, body?, urgency?, createdAt, dueAt?, meta? }] }
export interface GithubFixture {
  sourceId: string;
  sourceLabel?: string;
  sourceType?: "github-pr" | "ci";
  items: Array<{
    id: string; title: string; body?: string; urgency?: ReviewItem["urgency"];
    createdAt: string; dueAt?: string; meta?: Record<string, unknown>;
  }>;
}

export function githubSource(fixture: GithubFixture): Source {
  return { id: fixture.sourceId, type: fixture.sourceType ?? "github-pr", label: fixture.sourceLabel ?? fixture.sourceId };
}

export function githubItems(fixture: GithubFixture): ReviewItem[] {
  const type = fixture.sourceType ?? "github-pr";
  return fixture.items.map((i) => ({
    id: i.id,
    sourceId: fixture.sourceId,
    sourceType: type,
    title: i.title,
    body: i.body,
    urgency: i.urgency ?? "medium",
    createdAt: i.createdAt,
    dueAt: i.dueAt,
    status: "open" as const,
    meta: i.meta,
  }));
}

export function loadGithubFixture(path: string): { source: Source; items: ReviewItem[] } {
  const fixture = JSON.parse(readFileSync(path, "utf8")) as GithubFixture;
  return { source: githubSource(fixture), items: githubItems(fixture) };
}
