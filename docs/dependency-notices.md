# Dependency notices

Last reviewed: 2026-12-19

## Security overrides

`package.json` `overrides` force patched versions where a parent package pins a
vulnerable range. Remove each one once its parent ships a range that already
resolves to the patched version (check with `npm explain <package>`).

- `@tailwindcss/typography` → `postcss-selector-parser@^6.1.5`
  (GHSA-rj75-hqrm-r3gf). Typography pins `6.0.10` exactly; `6.1.x` is a
  same-major update.
- `app-builder-lib`, `@electron/universal`, `@typescript-eslint/typescript-estree`
  → `minimatch@^11.0.4` (GHSA-g3hv-75wg-m249, fixed only in `11.0.1+`). This
  crosses a major version: v11 removed `makeRe()`, `Minimatch#regexp`, and the
  `AST` class. None of the three parents uses them. They call only `minimatch()`,
  `new Minimatch()`, `.set`, `.negate`, and `.match(path, partial)`. Because
  `app-builder-lib` selects which files enter the desktop package, the override
  was verified on 2026-11-05 by packaging `--dir` builds before and after it:
  the asar listings matched entry-for-entry (94 entries; only content-hashed
  bundle names differed). Repeat that check whenever Electron Builder or this
  override changes.

Added in 1.9.1 (2026-12-19), for 21 advisories published after 1.9.0 (the rest
were fixed by `npm audit fix` within the declared ranges). ExcelJS appears below
only through its Node.js build: the app, on the web and on the desktop, loads
ExcelJS's prebuilt `exceljs.min.js`, which overrides do not change.

- `semver@^7` → `^7.8.6` (GHSA-rfgr-cjwv-66j6, ReDoS). Same major;
  `electron-updater` and `app-builder-lib` ask for `~7.7.3`, which excludes the
  fix.
- `unzipper@<0.12.5` → `^0.12.5` (GHSA-2756-j7rr-9464, Zip Slip).
  `app-builder-lib` (`^0.12.3`) unpacks the Electron download with it in every
  desktop build; this stays within its range. ExcelJS asks for `^0.10.11` and
  uses it only in its streaming workbook reader, which this project does not use.
- `tar@<8.0.2` → `^8.1.10` (24 advisories, such as GHSA-mhqm-9wj8-w7r4: files
  written outside the target folder, and memory or CPU exhaustion, from crafted
  archives). Crosses a major: `app-builder-lib` and `node-gyp` ask for `^7.5`.
  `app-builder-lib` uses it only for `.tar.*` archives (tar targets and Linux
  tool downloads); `node-gyp` only rebuilds native modules, and the packaged app
  has none. The 1.9.1 Windows installer was built with it.
- `@electron/asar@<4` → `^4.3.4`, `archiver@<8` → `^8.0.0` and
  `rimraf@<3` → `^6.1.5` (GHSA-c6wh-w8c3-cv3g in `glob`, and the `minimatch`
  advisories, which their older majors pull in). All three cross a major:
  - `@electron/asar`: asked for by `@electron/universal` (macOS universal builds)
    and `electron-winstaller` (Squirrel.Windows). This project makes neither.
  - `archiver`: ExcelJS asks for `^5.0.0` and uses it only in its streaming
    workbook writer, which this project does not use (ordinary reading and
    writing go through JSZip).
  - `rimraf`: asked for by `temp` (`~2.6.2`), under `electron-winstaller`
    (Squirrel.Windows only).
- `readdir-glob` → `minimatch@^11.0.19`. `archiver@8` brings `readdir-glob@3`,
  which asks for `minimatch@^10.2.2`; every 10.x is affected. `readdir-glob`
  only creates `Minimatch` objects and matches with them, which v11 keeps.

## Install scripts

The project explicitly approves these version-pinned dependency lifecycle scripts
in `.npmrc` and enables `strict-allow-scripts`, so an unreviewed script fails the
install:

- `@swc/core@1.13.2`: selects or verifies the native SWC binding used by the Vite
  React plugin.
- `esbuild@0.25.12`: installs and verifies the platform-specific esbuild binary
  used by Vite.
- `electron-winstaller@5.4.0`: selects the platform-specific 7-Zip executable
  used by Electron Builder's Windows installer tooling.

Keep these approvals pinned. When any listed version changes, review the new
package script before updating its approval.

## Dependencies fetched from a URL

npm 12 refuses dependencies fetched from a URL unless the project allows them.
`.npmrc` sets `allow-remote=root`: only URLs written in this `package.json` are
fetched, never one a dependency asks for. (npm 11 knows the same setting, with
the default `all`.)

- `xlsx@0.20.3` (SheetJS, Apache-2.0) from
  `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`. SheetJS publishes its
  current releases only on its own CDN; the npm registry's `xlsx` stops at
  0.18.5, which has known advisories. The grading section needs it to read the
  grading center's `.xls` files, which ExcelJS cannot read. The lock file's
  integrity hash pins the exact file, and the package has no install script.

Any other URL dependency needs the same review before it is added.

## Upstream deprecation notices

Two deprecated packages remain below direct dependencies we already have at
their latest published versions (checked 2026-12-19; the 1.9.1 overrides
removed the older `inflight`, `glob@7`, `rimraf@2` and `fstream`):

- `lodash.isequal@4.5.0`: from `electron-updater@6.8.12`, and from ExcelJS
  through `fast-csv`.
- `boolean@3.2.0`: from `electron-builder@26.18.1` (`@electron/get` →
  `global-agent`, an optional dependency).

Do not force incompatible transitive versions through npm overrides merely to
silence these messages. Recheck the paths with `npm explain <package>` whenever
ExcelJS, Electron Builder, or Electron Updater publishes an update. The enforced
production audit remains `npm run audit:security`, and the complete gate is
`npm run verify:release`.
