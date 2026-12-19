// Strict run of the grading tests on the real sample files (local only).
//
// The files live in private/grading-samples/ (gitignored: real student data). In a
// normal run their tests skip when the folder is missing, and a missing baseline is
// written. Here GRADING_SAMPLES=strict makes a missing file or baseline an error, and
// the baseline is only read, never written or updated. Extra arguments go to Vitest.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const vitest = join(dirname(require.resolve("vitest/package.json")), "vitest.mjs");

const result = spawnSync(
  process.execPath,
  [vitest, "run", "--project", "grading", ...process.argv.slice(2)],
  { stdio: "inherit", env: { ...process.env, GRADING_SAMPLES: "strict" } },
);
process.exit(result.status ?? 1);
