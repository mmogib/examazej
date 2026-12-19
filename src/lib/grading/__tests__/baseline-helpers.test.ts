/**
 * The real-data baselines are the reference the grading code is compared with, so a
 * test run must never write one (Codex 006, P2). Uses a temporary folder and made-up
 * text only.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { expectBaseline, hasSample } from "./helpers";

const dir = mkdtempSync(path.join(tmpdir(), "grading-baseline-"));
const file = (name: string) => path.join(dir, name);

afterEach(() => vi.unstubAllEnvs());
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("real-data baselines", () => {
  for (const mode of ["", "strict"]) {
    it(`a missing baseline fails and is not written (${mode || "normal"} run)`, async () => {
      vi.stubEnv("GRADING_SAMPLES", mode);
      const missing = file(`missing-${mode || "normal"}.json`);
      await expect(expectBaseline('{"a":1}', missing)).rejects.toThrow(/missing/);
      expect(existsSync(missing)).toBe(false);
    });

    it(`an existing baseline must match exactly and is never changed (${mode || "normal"} run)`, async () => {
      vi.stubEnv("GRADING_SAMPLES", mode);
      const existing = file(`existing-${mode || "normal"}.json`);
      writeFileSync(existing, "same");
      await expectBaseline("same", existing);
      await expect(expectBaseline("other", existing)).rejects.toThrow();
      expect(readFileSync(existing, "utf8")).toBe("same");
    });
  }

  it("only the record mode writes a baseline", async () => {
    vi.stubEnv("GRADING_SAMPLES", "record");
    const recorded = file("sub/recorded.json");
    await expectBaseline("new", recorded);
    expect(readFileSync(recorded, "utf8")).toBe("new");
  });

  it("a missing sample is skipped normally, and an error in strict mode", () => {
    vi.stubEnv("GRADING_SAMPLES", "");
    expect(hasSample(file("no-such-folder"))).toBe(false);
    vi.stubEnv("GRADING_SAMPLES", "strict");
    expect(() => hasSample(file("no-such-folder"))).toThrow(/strict/);
    expect(hasSample(dir)).toBe(true);
  });
});
