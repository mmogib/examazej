// `npm run gen:dummy -- [options]`: writes a dummy grading data set (students, keys and
// item-analysis files in every format the grading section reads) for testing.
// See `npm run gen:dummy -- --help`.
//
// The generator, scripts/generate-dummy-data.ts, is TypeScript and imports "@/..."
// paths, so it is loaded through Vite (already a dependency), with the app's "@" alias.
// Loading it runs it; its options are this script's arguments.
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  optimizeDeps: { noDiscovery: true },
});
try {
  await server.ssrLoadModule("/scripts/generate-dummy-data.ts");
} finally {
  await server.close();
}
