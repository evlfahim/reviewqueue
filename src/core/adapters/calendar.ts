import { readFileSync } from "node:fs";
import type { ReviewItem, Source } from "../types.js";

// Parse a local .ics file into calendar review items.
export function calendarSource(path: string): Source {
  return { id: "calendar", type: "calendar", label: path };
}

function unfold(text: string): string[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (line.startsWith(" ") || line.startsWith("\t")) out[out.length - 1] += line.slice(1);
    else out.push(line);
  }
  return out;
}

function parseDate(v: string): string | undefined {
  const m = v.match(/(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?(\d{2})?/);
  if (!m) return undefined;
  const [, y, mo, d, h = "00", mi = "00", s = "00"] = m;
  return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)).toISOString();
}

export function calendarItems(path: string): ReviewItem[] {
  const lines = unfold(readFileSync(path, "utf8"));
  const items: ReviewItem[] = [];
  let cur: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { cur = {}; continue; }
    if (line === "END:VEVENT") {
      if (cur && cur.SUMMARY) {
        const start = parseDate(cur.DTSTART ?? "");
        items.push({
          id: `cal:${cur.UID ?? cur.SUMMARY}`,
          sourceId: "calendar",
          sourceType: "calendar",
          title: cur.SUMMARY,
          body: cur.DESCRIPTION,
          urgency: "medium",
          createdAt: start ?? new Date().toISOString(),
          dueAt: start,
          status: "open",
          meta: { uid: cur.UID },
        });
      }
      cur = null;
      continue;
    }
    if (!cur) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(";")[0];
    cur[key] = line.slice(idx + 1);
  }
  return items;
}
