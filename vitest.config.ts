import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { createRequire } from "node:module";

const pkg = createRequire(import.meta.url)("./package.json") as { version: string };

// The grading tests (moved from the Regrade Tool) build and read whole workbooks, some
// with thousands of rows. They keep that app's 120-second timeout; the rest keep 5 s.
const GRADING_TESTS = "src/lib/grading/**/*.test.{ts,tsx}";

export default defineConfig({
  plugins: [react()],
  // vitest uses THIS config (not vite.config), so mirror the compile-time globals here or
  // any component that references them (Footer, useLatestRelease) throws if pulled into a test.
  define: {
    __DESKTOP__: JSON.stringify(false),
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  test: {
    globals: true,
    environment: "jsdom",
    // Node 25+ defines its own `localStorage` (empty without --localstorage-file), and
    // Vitest 4 then keeps it instead of jsdom's. Turn Node's off so tests get a browser's.
    execArgv: ["--no-experimental-webstorage"],
    setupFiles: [],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
    },
    projects: [
      { extends: true, test: { name: "app", exclude: [...configDefaults.exclude, GRADING_TESTS] } },
      { extends: true, test: { name: "grading", include: [GRADING_TESTS], testTimeout: 120_000 } },
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
