import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";

test.skip(Boolean(process.env.SITE_URL), "Requires the local production bundle");

test("the prerender renderer releases resources without a forced exit", () => {
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    let requests = 0;
    globalThis.fetch = () => { requests++; throw new Error("Unexpected build-time fetch"); };
    const { render, publishedRoutes } = await import("./dist-ssr/entry-prerender.js");
    assert.match(render("/nfl/0").body, /Loading matchup|Live matchup data loads/);
    assert.match(render("/nba/0").body, /Loading matchup|Live matchup data loads/);
    for (const { path } of publishedRoutes) render(path);
    assert.equal(requests, 0);
  `], { encoding: "utf8", env: { ...process.env, NODE_ENV: "production" }, timeout: 10_000 });
  expect(result.error).toBeUndefined();
  expect(result.status, result.stderr).toBe(0);
});

test("a prerender validation failure exits nonzero", () => {
  const cwd = mkdtempSync(join(tmpdir(), "halftimer-invalid-template-"));
  try {
    mkdirSync(join(cwd, "dist"));
    writeFileSync(join(cwd, "dist", "index.html"), "<html><head></head><body></body></html>");
    const result = spawnSync(process.execPath, [resolve("scripts/prerender.mjs")], { cwd, encoding: "utf8", timeout: 10_000 });
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain("Missing prerender root in Vite output");
    expect(result.stdout).not.toContain("indexable pages");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
