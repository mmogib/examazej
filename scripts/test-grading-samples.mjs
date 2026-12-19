// The grading tests on the real sample files (local only).
//
// The files live in private/grading-samples/ (gitignored: real student data). A test run
// only reads their baselines: a missing baseline is a failure, never written.
//
//   npm run test:grading-samples              strict: a missing sample file is an error too
//   npm run test:grading-samples -- --record  write the baselines (only on purpose, and only
//                                             from a known-good version: they are the reference)
//
// Other arguments go to Vitest.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const vitest = join(dirname(require.resolve("vitest/package.json")), "vitest.mjs");

const args = process.argv.slice(2);
const record = args.includes("--record");
const result = spawnSync(
  process.execPath,
  [vitest, "run", "--project", "grading", ...args.filter((a) => a !== "--record")],
  { stdio: "inherit", env: { ...process.env, GRADING_SAMPLES: record ? "record" : "strict" } },
);
process.exit(result.status ?? 1);
