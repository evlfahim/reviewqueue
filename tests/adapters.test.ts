import { test, expect } from "vitest";
import { loadGithubFixture } from "../src/core/adapters/github.js";
import { vaultItems, vaultSource } from "../src/core/adapters/vault.js";
import { calendarItems, calendarSource } from "../src/core/adapters/calendar.js";

test("github fixture loads source and items", () => {
  const { source, items } = loadGithubFixture("tests/fixtures/github.json");
  expect(source.type).toBe("github-pr");
  expect(items).toHaveLength(2);
  expect(items[0].urgency).toBe("high");
});

test("ci fixture loads as ci source", () => {
  const { source, items } = loadGithubFixture("tests/fixtures/ci.json");
  expect(source.type).toBe("ci");
  expect(items[0].sourceType).toBe("ci");
});

test("vault scan finds review-tagged notes recursively", () => {
  const items = vaultItems("tests/fixtures/vault");
  expect(items.map(i => i.id).sort()).toEqual(["vault:note1.md", "vault:sub/note3.md"]);
  expect(items.find(i => i.id === "vault:note1.md")?.urgency).toBe("high");
  expect(vaultSource("tests/fixtures/vault").type).toBe("vault");
});

test("calendar parses events", () => {
  const items = calendarItems("tests/fixtures/calendar.ics");
  expect(items).toHaveLength(2);
  expect(items[0].title).toBe("Team sync");
  expect(items[0].dueAt).toContain("2026-12-05");
  expect(calendarSource("tests/fixtures/calendar.ics").type).toBe("calendar");
});
