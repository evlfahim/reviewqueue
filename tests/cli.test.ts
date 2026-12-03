import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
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

  it("prints a clean error and exits 1 for unknown id", { timeout: 60000 }, () => {
    run("seed");
    const r = spawnSync("npx", ["tsx", "src/cli/index.ts", "act", "bogus-id", "approve", "--db", db], { encoding: "utf8" });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("Item not found: bogus-id");
    expect(r.stderr).not.toContain("at ");
  });
});
