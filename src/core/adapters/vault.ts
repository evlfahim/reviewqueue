import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { ReviewItem, Source } from "../types.js";

// Scan a markdown vault for notes. Notes with a "review" tag (or frontmatter status: review) become items.
export function vaultSource(vaultPath: string): Source {
  return { id: "vault", type: "vault", label: vaultPath };
}

function parseFrontmatter(text: string): { fm: Record<string, string>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: text };
  const fm: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx > 0) fm[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return { fm, body: m[2] };
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (entry.endsWith(".md")) out.push(p);
  }
  return out;
}

export function vaultItems(vaultPath: string): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const file of walk(vaultPath)) {
    const text = readFileSync(file, "utf8");
    const { fm, body } = parseFrontmatter(text);
    const tags = (fm.tags ?? "").toLowerCase();
    const isReview = tags.includes("review") || (fm.status ?? "").toLowerCase() === "review";
    if (!isReview) continue;
    const rel = relative(vaultPath, file);
    const title = fm.title ?? rel.replace(/\.md$/, "");
    const created = fm.created ?? fm.date ?? new Date(statSync(file).mtimeMs).toISOString();
    const urgency = (["critical", "high", "medium", "low"] as const).find((u) => u === (fm.urgency ?? "").toLowerCase()) ?? "medium";
    items.push({
      id: `vault:${rel}`,
      sourceId: "vault",
      sourceType: "vault",
      title,
      body: body.trim().slice(0, 500),
      urgency,
      createdAt: created,
      dueAt: fm.due,
      status: "open",
      meta: { path: rel },
    });
  }
  return items;
}
