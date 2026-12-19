import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import electron from "vite-plugin-electron/simple";
import path from "path";
import { createRequire, builtinModules } from "node:module";

// Read the app version from package.json (release.sh keeps it in lockstep) so the web UI
// (Footer, /download fallback) always shows the shipped version without a manual edit.
const pkg = createRequire(import.meta.url)("./package.json") as { version: string };

// Only Electron + Node built-ins are provided by the runtime; everything else (electron-updater
// and its deps) must be BUNDLED into main.mjs, because electron-builder excludes node_modules
// from the package (see electron-builder.yml) — nothing there is require-able at runtime.
const nodeExternals = [
  "electron",
  ...builtinModules,
  ...builtinModules.map((m) => `node:${m}`),
];

// Main = ESM (.mjs) — Electron supports an ESM entrypoint (since 28).
const emitMjs = (name: string) => ({
  build: {
    rollupOptions: {
      external: nodeExternals,
      output: { entryFileNames: `${name}.mjs` },
    },
  },
});

// Preload = CommonJS (.cjs) — a sandboxed preload (sandbox:true) cannot be ESM.
const emitCjs = (name: string, entry: string) => ({
  build: {
    lib: { entry, formats: ["cjs" as const] },
    rollupOptions: { output: { entryFileNames: `${name}.cjs` } },
  },
});

// Inject a CSP <meta> into the DESKTOP production build so a CSP reliably applies under
// file:// (webRequest response headers are unreliable there). Build-only, so it never
// breaks Vite's dev HMR. Blocks all external resources (default-src 'self'); 'unsafe-inline'
// is kept because Vite emits a small inline module-preload script — the hard no-network
// guarantee is the main-process request block; this is defense-in-depth.
const desktopCsp = () => ({
  name: "examazej-desktop-csp",
  apply: "build" as const,
  transformIndexHtml(html: string) {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join("; ");
    return html.replace(
      /<head>/,
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}">`
    );
  },
});

// vite-plugin-electron 1.1.x expresses two Rolldown-only hints before it
// converts its configuration for Vite 6. Remove those already-converted hints
// from the nested Rollup builds so Vite 6 receives only supported options.
const electronRollupCompatibility = (): Plugin => ({
  name: "examazej-electron-rollup-compatibility",
  enforce: "post",
  config(config) {
    const rollupOptions = config.build?.rollupOptions;
    if (!rollupOptions) return;

    delete (rollupOptions as typeof rollupOptions & { platform?: unknown })
      .platform;

    const outputs = Array.isArray(rollupOptions.output)
      ? rollupOptions.output
      : [rollupOptions.output];
    for (const output of outputs) {
      if (output) {
        delete (output as typeof output & { codeSplitting?: unknown })
          .codeSplitting;
      }
    }
  },
});

const rendererManualChunks = (id: string): string | undefined => {
  const modulePath = id.replaceAll("\\", "/");
  if (!modulePath.includes("node_modules")) return undefined;
  if (modulePath.includes("/node_modules/katex/")) {
    return "vendor-math";
  }
  if (modulePath.includes("@tiptap") || modulePath.includes("prosemirror")) {
    return "vendor-editor";
  }
  if (modulePath.includes("recharts") || modulePath.includes("d3-")) {
    return "vendor-charts";
  }
  if (
    ["react", "react-dom", "react-router", "react-router-dom", "scheduler"].some(
      (packageName) => modulePath.includes(`/node_modules/${packageName}/`),
    ) || modulePath.includes("/node_modules/@tanstack/")
  ) {
    return "vendor-react";
  }
  if (
    modulePath.includes("/node_modules/@radix-ui/") ||
    modulePath.includes("/node_modules/lucide-react/")
  ) {
    return "vendor-ui";
  }
  return undefined;
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Desktop (Electron) build/dev is selected with `--mode desktop`.
  const isDesktop = mode === "desktop";
  // KFUPM university server (Django) build: `npm run build:django`. Django serves the
  // built files from /static/frontend/ (requested by the server's admin).
  const isDjango = mode === "django";

  return {
    // Electron loads assets over file:// → relative paths; web stays absolute.
    base: isDesktop ? "./" : isDjango ? "/static/frontend/" : "/",
    // Compile-time flag: literal `false` on web, so desktop-only branches are
    // dead-code-eliminated. NOTE: vitest inherits this define too — if a standalone
    // vitest.config.ts is ever added, it must re-declare __DESKTOP__ or tests throw.
    define: {
      __DESKTOP__: JSON.stringify(isDesktop),
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    server: {
      host: "::",
      port: 8080,
    },
    build: {
      // ExcelJS ships a pre-bundled browser module. It is isolated and loaded only
      // when an Excel import/export is requested, so its known 940 kB chunk is not
      // part of the initial application download.
      chunkSizeWarningLimit: 950,
      rollupOptions: {
        output: {
          manualChunks: rendererManualChunks,
        },
      },
    },
    plugins: [
      react(),
      isDesktop && desktopCsp(),
      isDesktop &&
        electron({
          main: {
            entry: "electron/main.ts",
            vite: {
              ...emitMjs("main"),
              plugins: [electronRollupCompatibility()],
            },
          },
          preload: {
            input: "electron/preload.ts",
            vite: {
              ...emitCjs("preload", "electron/preload.ts"),
              plugins: [electronRollupCompatibility()],
            },
          },
        }),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
