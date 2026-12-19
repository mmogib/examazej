import { describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { getNpmInvocation } from "../npm-command.mjs";
import { ensureSystemCa, runNpmAudit } from "../npm-audit.mjs";
import {
  DJANGO_BASE,
  FORBIDDEN_BUILD_WARNINGS,
  findBuildProblem,
  runCleanBuild,
} from "../run-clean-build.mjs";
import { RELEASE_CHECKS, runReleaseChecks } from "../verify-release.mjs";
import { CI_NPM_SPEC, runLockfileCheck } from "../check-lockfile.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

describe("release verification", () => {
  it("runs every release check in the approved order", () => {
    expect(RELEASE_CHECKS.map((check) => check.script)).toEqual([
      "lockfile:check",
      "audit:security",
      "lint:strict",
      "typecheck",
      "test:run",
      "build:clean",
      "build:django:clean",
      "build:desktop:clean",
    ]);
  });

  it("stops after the first failed check", () => {
    const visited = [];
    const status = runReleaseChecks({
      log: vi.fn(),
      runScript(script) {
        visited.push(script);
        return script === "typecheck" ? 2 : 0;
      },
    });

    expect(status).toBe(2);
    expect(visited).toEqual(["lockfile:check", "audit:security", "lint:strict", "typecheck"]);
  });
});

describe("npm audit runner", () => {
  it("runs npm through Node on Windows without invoking a command shell", () => {
    expect(
      getNpmInvocation({
        env: { npm_execpath: "C:\\npm\\bin\\npm-cli.js" },
        execPath: "C:\\Program Files\\nodejs\\node.exe",
        platform: "win32",
      }),
    ).toEqual({
      command: "C:\\Program Files\\nodejs\\node.exe",
      argsPrefix: ["C:\\npm\\bin\\npm-cli.js"],
    });
  });

  it("preserves existing Node options and appends the system CA flag once", () => {
    expect(ensureSystemCa("--max-old-space-size=4096")).toBe(
      "--max-old-space-size=4096 --use-system-ca",
    );
    expect(ensureSystemCa("--use-system-ca")).toBe("--use-system-ca");
  });

  it("runs a low-threshold audit without a shell", () => {
    const spawn = vi.fn(() => ({ status: 0 }));
    const status = runNpmAudit({
      env: {
        NODE_OPTIONS: "--trace-warnings",
        npm_execpath: "C:\\npm\\bin\\npm-cli.js",
        npm_config_allow_scripts: "@anthropic-ai/claude-code",
      },
      execPath: "C:\\Program Files\\nodejs\\node.exe",
      platform: "win32",
      spawn,
    });

    expect(status).toBe(0);
    expect(spawn).toHaveBeenCalledWith(
      "C:\\Program Files\\nodejs\\node.exe",
      ["C:\\npm\\bin\\npm-cli.js", "audit", "--audit-level=low"],
      expect.objectContaining({
        env: expect.objectContaining({
          NODE_OPTIONS: "--trace-warnings --use-system-ca",
        }),
        shell: false,
        stdio: "inherit",
      }),
    );
    expect(spawn.mock.calls[0][2].env).not.toHaveProperty(
      "npm_config_allow_scripts",
    );
  });
});

describe("lock file check", () => {
  const win = {
    env: {
      npm_execpath: "C:\\npm\\bin\\npm-cli.js",
      npm_config_allow_scripts: "@anthropic-ai/claude-code",
    },
    execPath: "C:\\Program Files\\nodejs\\node.exe",
    platform: "win32",
  };
  const npmWith = (version, ciStatus = 0) =>
    vi.fn((command, args) =>
      args.includes("--version") ? { status: 0, stdout: `${version}\n` } : { status: ciStatus },
    );

  it("runs npm ci --dry-run directly (not launched by another npm) in a temporary copy", () => {
    const spawn = npmWith("12.2.3");
    const status = runLockfileCheck({ root: repositoryRoot, ...win, spawn, log: vi.fn() });

    expect(status).toBe(0);
    const [command, args, options] = spawn.mock.calls[1];
    expect(command).toBe("C:\\Program Files\\nodejs\\node.exe");
    expect(args).toEqual(["C:\\npm\\bin\\npm-cli.js", "ci", "--dry-run", "--ignore-scripts"]);
    expect(options.cwd).not.toBe(repositoryRoot);
    expect(options.shell).toBe(false);
    expect(options.env).not.toHaveProperty("npm_config_allow_scripts");
    expect(options.env.NODE_OPTIONS).toContain("--use-system-ca");
  });

  it("refuses when this machine's npm is not CI's major version", () => {
    const spawn = npmWith("11.21.3");
    const log = vi.fn();
    expect(runLockfileCheck({ root: repositoryRoot, ...win, spawn, log })).toBe(1);
    expect(spawn).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatch(/CI installs with npm@12, but this machine has npm 11\.21\.3/);
  });

  it("fails when npm ci rejects the lock file", () => {
    const spawn = npmWith("12.0.0", 1);
    expect(runLockfileCheck({ root: repositoryRoot, ...win, spawn, log: vi.fn() })).toBe(1);
  });

  it.each(["desktop-release.yml", "quality.yml"])(
    "%s installs CI_NPM_SPEC globally, outside the project, then runs a plain npm ci",
    (file) => {
      const workflow = readFileSync(resolve(repositoryRoot, ".github", "workflows", file), "utf8")
        .replace(/\r/g, "");
      expect(workflow).toContain(`run: npm install -g ${CI_NPM_SPEC}`);
      // The install step's version check names the same major as CI_NPM_SPEC.
      const major = CI_NPM_SPEC.split("@")[1];
      expect(workflow).toContain(`$version.StartsWith("${major}.")`);
      expect(workflow).not.toMatch(new RegExp(`StartsWith\\("(?!${major}\\.)\\d+\\.`));
      // Node comes from .nvmrc, the same file Netlify and local version managers read.
      expect(workflow).toContain("node-version-file: .nvmrc");
      expect(workflow).not.toMatch(/node-version:\s/);
      expect(workflow).toMatch(/working-directory: \$\{\{ runner\.temp \}\}\s+run: npm install -g/);
      expect(workflow).toMatch(/^\s+npm ci$/m);
      expect(workflow).not.toMatch(/run: npm ci\b/);
      // The npm must not be launched by another npm (npx), which breaks .npmrc's allow-scripts.
      expect(workflow).not.toMatch(/^[ \t]*(run:)?[^#\n]*\bnpx\b/m);
    },
  );
});

describe("clean build runner", () => {
  it.each(FORBIDDEN_BUILD_WARNINGS)(
    "rejects the build warning %s",
    (warning) => {
      expect(findBuildProblem({ output: `before\n${warning}\nafter`, status: 0 })).toBe(
        warning,
      );
    },
  );

  it("returns the build status before scanning warnings", () => {
    expect(findBuildProblem({ output: "clean output", status: 7 })).toBe(
      "Build command exited with status 7",
    );
  });

  it("accepts warning-free successful output", () => {
    expect(findBuildProblem({ output: "built in 4.2s", status: 0 })).toBeNull();
  });

  describe("University (Django) build", () => {
    const run = (indexHtml) => {
      const stderr = { write: vi.fn() };
      const status = runCleanBuild("django", {
        env: { npm_execpath: "C:\\npm\\bin\\npm-cli.js" },
        platform: "win32",
        spawn: vi.fn(() => ({ status: 0, stdout: "built in 9s", stderr: "" })),
        readFile: () => indexHtml,
        stdout: { write: vi.fn() },
        stderr,
      });
      return { status, message: stderr.write.mock.calls.map((call) => call[0]).join("") };
    };

    it(`accepts a build that loads its code from ${DJANGO_BASE}`, () => {
      expect(run(`<script type="module" src="${DJANGO_BASE}assets/index-abc.js"></script>`).status).toBe(0);
    });

    it("rejects a build that loads its code from the site root", () => {
      const { status, message } = run('<script type="module" src="/assets/index-abc.js"></script>');
      expect(status).toBe(1);
      expect(message).toContain(`does not load its code from ${DJANGO_BASE}`);
    });
  });
});

describe("release integration", () => {
  it("the app never hard-codes a root path to a public file (the Django build serves them elsewhere)", () => {
    // Vite rewrites such paths in index.html, not in code: write `${import.meta.env.BASE_URL}name.png`.
    const sourceRoot = resolve(repositoryRoot, "src");
    const offenders = readdirSync(sourceRoot, { recursive: true })
      .map(String)
      .filter((file) => /\.(tsx?|css)$/.test(file) && !file.includes("__tests__"))
      .flatMap((file) => {
        const text = readFileSync(resolve(sourceRoot, file), "utf8");
        const found = text.match(/(?:src|href)=["'`]\/(?!\/)[^"'`\s]+\.(?:png|jpe?g|svg|ico|webp|gif)["'`]/g) ?? [];
        return found.map((match) => `${file}: ${match}`);
      });
    expect(offenders).toEqual([]);
  });

  it("excludes generated coverage output from strict lint", () => {
    const eslintConfig = readFileSync(
      resolve(repositoryRoot, "eslint.config.js"),
      "utf8",
    );

    expect(eslintConfig).toMatch(/ignores:\s*\[[^\]]*"coverage"/s);
  });

  it(".nvmrc names one Node major version for CI, Netlify and local tools", () => {
    expect(readFileSync(resolve(repositoryRoot, ".nvmrc"), "utf8").trim()).toMatch(/^\d+$/);
  });

  it("pins every reviewed dependency install script", () => {
    const npmConfig = readFileSync(
      resolve(repositoryRoot, ".npmrc"),
      "utf8",
    );

    expect(npmConfig).toContain(
      "allow-scripts=@swc/core@1.13.2,electron-winstaller@5.4.0,esbuild@0.25.12",
    );
    expect(npmConfig).toContain("strict-allow-scripts=true");
  });

  it("runs verification after the clean-tree check and before version mutation", () => {
    const releaseScript = readFileSync(
      resolve(repositoryRoot, "scripts", "release.sh"),
      "utf8",
    );
    const cleanTreeCheck = releaseScript.indexOf("git status --porcelain");
    const verification = releaseScript.indexOf("npm run verify:release");
    const versionRead = releaseScript.indexOf("CURRENT_VERSION=");

    expect(cleanTreeCheck).toBeGreaterThan(-1);
    expect(verification).toBeGreaterThan(cleanTreeCheck);
    expect(verification).toBeLessThan(versionRead);
  });

  it("runs the same read-only gate in CI", () => {
    const workflow = readFileSync(
      resolve(repositoryRoot, ".github", "workflows", "quality.yml"),
      "utf8",
    );

    expect(workflow).toContain("contents: read");
    expect(workflow).toContain("pull_request:");
    expect(workflow).toContain("push:");
    expect(workflow).toContain("main");
    expect(workflow).toContain("new-feat");
    expect(workflow).toContain("node-version-file: .nvmrc");
    expect(workflow).toContain("npm ci");
    expect(workflow).toContain("npm run verify:release");
  });
});
