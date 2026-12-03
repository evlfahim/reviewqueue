import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let dir: string;
let db: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "rq-cli-")); db = join(dir, "test.db"); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(...args: string[]) {
  return execFileSync("npx", ["tsx", "src/cli/index.ts", ...args, "--db", db], { encoding: "utf8" });
}

describe("CLI", () => {
  it("seeds, lists, shows next, and acts", { timeout: 60000 }, () => {
    run("seed");
    const list = run("list");
    expect(list).toContain("ci-1");
    expect(list).toContain("pr-1");
    const next = run("next");
    expect(next).toContain("ci-1");
    const act = run("act", "ci-1", "approve");
    expect(act).toContain("done");
    const next2 = run("next");
    expect(next2).not.toContain("ci-1");
  });
});
