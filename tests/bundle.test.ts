import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("Theme bundle", () => {
  let tmpDir: string;
  let bundle: string;

  beforeAll(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "bundle-test-"));
    const outfile = join(tmpDir, "index.js");
    const proc = Bun.spawnSync([
      "bun",
      "build",
      join(import.meta.dir, "..", "src", "index.ts"),
      "--outfile",
      outfile,
      "--target",
      "node",
      "--format",
      "esm",
      "--packages=bundle",
    ]);
    expect(proc.exitCode).toBe(0);
    bundle = readFileSync(outfile, "utf-8");
  });

  afterAll(() => {
    if (existsSync(tmpDir)) {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("does not import or require fs, path, url or http", () => {
    const modules = ["fs", "path", "url", "http", "https"];
    const names = modules.flatMap((name) => [name, `node:${name}`]).join("|");
    const importPattern = new RegExp(
      `(?:from\\s*|import\\s*\\(?\\s*|require\\s*\\(\\s*|__require\\s*\\(\\s*)["'](?:${names})["']`,
    );
    expect(bundle).not.toMatch(importPattern);
  });
});
