# CLAUDE.MD - AI Assistant Context

**Last Updated**: 2026-12-20
**Version**: 1.10.0

---

## What This App Does

**Examazej** (tagline: *Multiple-Choice Exam Randomizer*) generates multiple versions of multiple-choice exams from LaTeX, CSV, or Excel templates. Questions and answer options are shuffled deterministically using seed-based randomization for reproducibility. All processing is client-side (browser only). No authentication -- open access.

Its second section, **Grade & Analyze** (`/grade`, since the 1.10 work), re-grades an exam the grading center has scored and analyzes every question across versions. It was the separate Regrade Tool (`mmogib/exam-regrading-item-analysis`, last version 1.9.1).

> **Branding:** the app was unified under the single name **Examazej** (English *Exam* + Arabic *مزيج / mazeej*, "blend/mix") in v1.6.2 — replacing the prior inconsistent names (Shuffler / Exam Generator / MC Exam Randomizer / Exam Shuffler).

## Desktop App (Examazej) — v1.10.0 SHIPPED ✅ (Phases 0–5 done; auto-update proven on personal + KFUPM-managed machines; Phase 6 signing now OPTIONAL for KFUPM)

**Live as of 2026-11-25 — v0.1 pilot functionally complete; latest shipped v1.10.0** (Grade & Analyze: the grading tool joined Examazej; 1.9.1 brought Electron 45.8.2 and dependency security fixes, 1.9.0 the Questions page) (1.8.0 and 1.8.1 shipped on the web only: their installer builds failed on npm 10 vs 11, see "One npm major" under Releasing). The Windows desktop app ships as a thin **Electron** shell around the *same* web build. Shipping is one command — `./scripts/release.sh patch` runs the strict pre-release quality gate, then bumps + tags + pushes, which triggers Netlify (web deploy) **and** CI (`.github/workflows/desktop-release.yml`, windows-latest) that builds the unsigned NSIS installer and auto-publishes it to the GitHub Release. The guided **`/download`** page serves the latest `.exe` + sha256 from `/releases/latest`. **Auto-update is proven end-to-end** (electron-updater: check-on-launch → silent download → subtle "Restart now" toast → install-on-quit; verified live v1.6.3→v1.6.4, and v1.6.4→v1.6.5 on **both a personal machine and a KFUPM-managed machine** — AD domain-joined, Netskope TLS-inspection proxy, standard non-admin user — both updated flawlessly). The gate requires a zero-vulnerability production audit.

**Phase 6 (code signing) — reassessed 2026-07-05, now OPTIONAL for KFUPM.** On-machine checks proved KFUPM managed machines run the **unsigned per-user installer + auto-update fine**: no WDAC, permissive (audit-only) AppLocker, PowerShell FullLanguage, SmartScreen only a one-time "Run anyway", and the sole real gate (local admin) is sidestepped by the per-user install. So signing is **not needed for internal users** — only for **external / other-university / personal** machines. If pursued: **Azure Trusted Signing is geo-blocked for KSA and issues no EV**, and **EV no longer bypasses SmartScreen** (removed 2024) → lean = **cloud-HSM OV cert under KFUPM's identity**, or **KFUPM's own internal CA** (ADCS root trusted domain-wide) for internal signing. Full analysis + university-meeting checklist: `notes/desktop-code-signing.md` (local/gitignored). Full plan: `notes/desktop-app-plan.md`. Key decisions:

- **Electron** (bundles its own Chromium — a hard requirement, which rules out Tauri) · **Windows-first** · **one repo** (`mmogib/examazej`) · `electron-builder` **NSIS per-user** installer (no admin/UAC).
- **Auto-update:** `electron-updater` + **GitHub Releases** (public repo). Check-on-launch → silent download → install-on-quit → subtle `sonner` toast.
- **Parity:** desktop loads the same `dist/`; only thin shell deltas, all gated behind a `__DESKTOP__` build flag — `HashRouter`, boots to `/app` (skips Landing), enforced-offline, native Windows menu.
- **Offline/trust:** self-host fonts (drop the Google Fonts `@import`) so the app makes zero network calls; v0.1 ships **unsigned** (SmartScreen warning accepted), code-signing later.
- **Branding/icon:** name **Examazej**; icon source in `assets/branding/icon/`, generated via `scripts/gen-icons.ps1` → `build/icon.ico` (desktop) + `public/` favicons (web). `appId` = `io.github.mmogib.examazej`.

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite (port 8080)
- **UI**: shadcn/ui + Radix UI + Tailwind CSS
- **State**: TanStack Query, React Hook Form + Zod
- **Rich Text**: TipTap editor + KaTeX (LaTeX math)
- **Routing**: React Router v6
- **Testing**: Vitest (752 tests). Two projects in `vitest.config.ts`: `app`, and `grading` with a 120 s timeout
- **Node**: 26, named in `.nvmrc` (the GitHub workflows and Netlify read it), with npm 12 (see "One npm major" under Releasing)

## Architecture Constraints

- **Client-side only** -- all exam generation in browser, no backend, no auth
- **Deterministic RNG** -- LCG + Fisher-Yates in `rng.ts`; never modify the algorithm
- **No `console.log`** -- use logger utility (`createLogger`) instead
- **CRITICAL: No business logic inside logger callbacks** -- `logger.group()` / `logger.time()` are tree-shaken in production

## Project Structure

```
src/
  lib/
    core/           # Business logic (parser, latex, versioning, rng, settings)
    core/__tests__/  # Test suite (rng, parser, latex, versioning, settings)
    parsers/        # CSV, Excel, adapter (converts to LaTeX format)
    generators/     # CSV/Excel template generators
    utils/          # logger, tag-validator, page-count-analyzer, seed-generator
    grading/        # Grading logic (excel-utils, grading-center, dummy-data, wizard-state) + tests
    types.ts        # TypeScript interfaces
  grading/          # Grade & Analyze: GradingSection (lazy), the wizard and its steps
  pages/            # Landing, Index, Start, Details, Questions, Results, Documentation
  components/ui/    # shadcn/ui components + template-dialog, file-upload
```

### Two sections: Make exams and Grade & Analyze
- `/app` and `/grade` share one workspace (`components/layout/Workspace.tsx`), outside `<Routes>` in `App.tsx`. Each section is mounted on its first visit and then kept, hidden while the other is shown, so drafts survive a switch (also Back/Forward). The grading section is `lazy` (its chunk, with SheetJS, about 640 kB)
- `hooks/use-section.ts`: `useSectionActive()` is false in the hidden section. **Any new global listener (keys, desktop menu commands) must check it.** The shared Dialog, AlertDialog, Sheet and Select roots close while their section is hidden (`useSectionOverlay`); a new modal kind (Drawer, Popover, DropdownMenu) needs the same
- A failure in the grading section stays there (`SectionErrorBoundary` in the workspace; its Try again loads the section's code again, `grading/load-grading-section.ts`, since React never retries a failed `lazy` load); grading's storage never throws (`wizard-state.ts`), and the wizard warns when its work is not being saved (blocked or full storage). After a reload or restart only the student file, an applied key, an accepted mapping file and the step come back; unapplied edits, points and results survive only a section switch (Codex 006)
- Header: `SectionSwitch` ("Make exams" / "Grade & Analyze"); in-app links to the other section use `Link` or `SectionLink`
- Documentation has a "Grade & Analyze" tab (`components/docs/GradingDocs.tsx`), opened first from that section. Dr. Nasir Abbas is credited there and in the release notes (first version, in R), never in the app's header, footer or About

### Grading code (moved from the Regrade Tool, 2026-12-19)
- `src/grading/` and `src/lib/grading/` came from the standalone grading app (repo `mmogib/exam-regrading-item-analysis`, its last version 1.9.1). Plan: `notes/grading-merge-plan.md`
- Type-checked in strict mode (`tsconfig.grading.json`, part of `npm run typecheck`); the rest of the app is not strict
- Reads `.xls`/`.xlsx`/`.csv` with SheetJS (`xlsx`, from the SheetJS CDN: see `docs/dependency-notices.md`); ExcelJS stays for the exam side
- Labels in its comments such as P11, P12, "011 D2" or "channel 005" refer to the Regrade Tool's own Codex exchanges, not to this repo's `channels/`
- **Real student data**: the local-only grading tests read `private/grading-samples/` (gitignored; never commit anything under `private/`, never show it to Codex). They skip where it is missing. Every run only reads the baselines (recorded by the grading app 1.9.1): a missing or different one fails. `npm run test:grading-samples` also fails on a missing sample; `-- --record` writes baselines, only on purpose from a known-good version
- `npm run gen:dummy -- --help`: writes made-up grading test data (student files in every format, keys, item-analysis files, expected results) to `dummy_data/` (gitignored). `scripts/gen-dummy.mjs` loads the TypeScript generator through Vite

## Key Concepts

### Question Types (Inferred)
- **MCQ**: Has 2+ options (auto-detected)
- **Open-Ended**: Has 0 options (auto-detected)
- No `type` field -- types are inferred from structure

### Question Tags
Lock tags are independent; "position" means the slot within the question's group.
- `fixed` -- Locks position AND option order (shorthand for the next two)
- `fixed-position` -- Locks position only; options still shuffle
- `fixed-options` -- Locks option order only; ignored (with a warning) on open-ended
- `correct:X` -- LaTeX only: correct option letter A-E; absent = A. CSV/Excel use the `Correct` column
- `fixed-options:X` -- Keeps option X (several: `fixed-options:DE`) at its letter in every version; the rest shuffle (`pinnedOptions` = indices). Shuffle draws the RNG exactly like an unpinned question, so a pin never changes other questions
- `separate-page` -- Forces question onto its own page
- Redundant combos (`fixed` + `fixed-options`/`fixed-position`) warn, never error; a bad or out-of-range answer letter is an error
- **Answer truth**: `choices[1]` is the correct index everywhere; `correctOptionLetter` is deprecated (old sessions only). Use `getCorrectLetter()` / `getLockTags()` / `getLockLabels()` from `src/lib/core/question-flags.ts`
- **Exporters** write the canonical lock tags plus `%{#correct:X}` on every MCQ, so a re-imported template reproduces the same versions for the same seed
- Reader warnings (`ParsedLatexTemplate.warnings`, `ImportInfo.warnings`) are only about the file (version stamp, redundant or ignored tags). The readers record markers (`legacyPin`, `answerAssumed`); every note about questions (Details, Questions page) is derived from the current questions and markers in `src/lib/core/import-notes.ts`, never stored
- **Compatibility check** (`src/lib/core/__tests__/compat/`): fixtures of every format, old and new, must give exactly 1.8.4's versions, answers, mapping files and documents. The expected output was recorded by running the same pipeline on the released 1.8.4 code; see its README before changing a fixture. One deliberate difference: since 1.10 a question whose options are all locked has its own letters as permutation in `_mapping.csv` (ABCD for four options; 1.8.4 wrote ABCDE). The check writes ABCDE back for those questions before comparing (`asWrittenBy184`)

### File Versions (`app_version`)
- Every template the app writes (LaTeX `%app_version=`, CSV/Excel settings row, session JSON) carries `app_version`; logic in `src/lib/core/app-version.ts`
- Missing or unreadable stamp = file made before v1.8.0. **Any change to what a tag means must be gated on the file's version** (add a constant like `PINNED_OPTIONS_VERSION` and bump `NEWEST_RULES_VERSION`)
- In a pre-1.8 LaTeX file, `fixed-options:X` without `correct:` takes X as the answer (what the tag meant then), and the question gets `legacyPin`. Details and the Questions page note that the tag now keeps only X in place (while the pins are there) and that the answer came from the letter (until it is checked)
- **Exams printed by older releases are not made again (D15/D16).** The shuffle changed in 1.5.1 (seed hashing), 1.8 changed what `fixed-options:X` and `fixed` in a `(n)` group do and how tags are read, and a file does not say which release printed it. A file without `app_version` gets `OlderFileWarning` on Details and `OlderFileReminder` on Results (`isOlderFile`); the docs tell users to grade old exams with the answer key printed with them, and give an AI prompt that turns an old exam PDF into the `_mapping.csv` the Regrade Tool reads. No per-question old-exam fixes, no answer-key warning box. Never word a note as if the old exams can be made again; never add dates
- `getTemplateVersion()` stamps max(package version, newest rules version), so dev builds before the release bump still write a v1.8 stamp
- **Grouping rule**: A `separate-page` question must be alone in its own size-1 group. Sharing a group with other questions causes version-dependent page counts (Details page hard-errors this)

### Questions Page (UI tag editor, v1.9)
- `Start → Details → Questions → Results`; Details also has "Generate now". Design and decisions D1-D16: `notes/questions-page.md`
- Edits are pure functions in `src/lib/core/question-edits.ts`, saved at once through `onDataUpdated`. A question's identity is its master index. `Index.tsx` keeps the uploaded questions as the baseline ("Changed", Reset, changed answers)
- Flags are kept as read; the page never creates `fixed`. When an edit brings a question's locks and pins back to the uploaded ones, the uploaded flags are restored exactly (`fixed` and `fixedPosition` + `fixedOptions` shuffle differently in `(n)`)
- One route into Results (`requestResults` in `Index.tsx`) confirms changed answers; asked again only when the list changes. Documentation is shown over the current step, which stays mounted
- `answerChecked` (set by picking or confirming an answer) ends the assumed / from-the-letter answer notes; it is saved in the session file. `_template.tex` carries no markers (it states every answer)

### Three Grouping Modes
- **Standard `5`**: Fixed position, questions shuffle within
- **Parentheses `(5)`**: Group shuffles position, questions keep order (dependent questions)
- **Square Brackets `[5]`**: Group shuffles position, questions shuffle within (topic grouping)
- **Mixed**: `5,(10),[15],20`

### Input Formats
- **LaTeX** (.tex): Markers `%{#q}`, `%{#o}`, `%{#setting}`, `%{#instructions}`, `%{#preamble}`
- **CSV** (.csv): 4 sections (`# settings`, `# instructions`, `# preamble`, `# questions`)
- **Excel** (.xlsx): 4 sheets (Settings, Instructions, Preamble, Questions)
- See `notes/latex-format-reference.md` for detailed marker syntax

### Deterministic Shuffling
- Seed-based LCG + Fisher-Yates shuffle in `src/lib/core/rng.ts`
- Same seed = identical output, always
- Mappings identify questions by their master position (`masterNumberOf` in `versioning.ts`), never by text: two questions can share the same wording
- Exporters write `fixed-position` + `fixed-options` as those two tags, never as `fixed`: inside a `(n)` group the two draw the RNG differently (`getLockTags`)

## Conventions & Rules

### DO NOT
- Add authentication back (removed intentionally)
- Create backend endpoints (client-side only)
- Modify core RNG algorithm (reproducibility requirement)
- Use `console.log()` directly (use `createLogger()` from `src/lib/utils/logger.ts`)
- Put business logic inside `logger.group()` / `logger.time()` callbacks (tree-shaken in production)
- Use hardcoded exam metadata in `generateTemplateSettings()` (use user input)
- Change `generateTemplateSettings()` to positional parameters (use config object)

### DO
- Use shadcn/ui + Tailwind CSS for UI
- Use config object pattern for functions with 5+ parameters
- Use Zod for validation
- Use scoped loggers: `const logger = createLogger('MODULE_NAME')`

### Code Style
- TypeScript strict mode, 2-space indent
- PascalCase components, camelCase functions/variables
- Named exports preferred
- Tailwind CSS with `cn()` helper

## Development

```bash
npm install          # Install dependencies
npm run dev          # Dev server (localhost:8080)
npm run build        # Production build
npm run build:django # KFUPM university server build (Django serves it from /static/frontend/)
npm run verify:release  # Canonical audit, lint, typecheck, test, and build gate
npm run test:run     # Run the complete test suite once
npm run test:coverage  # Coverage report
```

### Git Branches
- `main` -- Production (Netlify deploys it automatically; for the KFUPM university server, `npm run build:django` and hand `dist/` to its admin)
- `new-feat` -- Current feature branch

### Releasing
```bash
./scripts/release.sh          # minor (1.5.1 -> 1.6.0)
./scripts/release.sh patch    # patch (1.5.1 -> 1.5.2)
./scripts/release.sh major    # major (1.5.1 -> 2.0.0)
```
Bumps version, commits, tags, merges to main, and pushes. Run from a clean feature
branch. Before changing any release state, the script requires
`npm run verify:release` to pass.

**URL dependencies:** npm 12 refuses dependencies fetched from a URL unless allowed; `.npmrc` sets `allow-remote=root` for SheetJS (see `docs/dependency-notices.md`).

**One npm major (npm 12, since 2026-12-19; npm 11 before):** `package-lock.json` is written by the npm major named in `CI_NPM_SPEC` (`scripts/check-lockfile.mjs`). The rule exists because an older npm can reject the lock file: npm 10 (bundled with Node 22) rejected npm 11's because of the nested `overrides`. npm must also run directly: launched by another npm (`npx npm@11 ci` under npm 10) it gets `.npmrc`'s `allow-scripts` as an env setting and fails with EALLOWSCRIPTS. The v1.8.0 and v1.8.1 installer builds failed on these two problems. So CI runs `npm install -g <CI_NPM_SPEC>` (outside the project), checks the major, and runs a plain `npm ci`; the gate's first check (`lockfile:check`) requires the same local major and dry-runs `npm ci` directly in a temp copy. Change `CI_NPM_SPEC` and both workflows together (a test enforces it). Before the switch to npm 12 it was checked that npm 12 writes the same lock file as npm 11, that npm 11 accepts npm 12's, and that npm 12 enforces `strict-allow-scripts` (ESTRICTALLOWSCRIPTS).

## Testing

Run `npm run verify:release` before release or integration. It enforces:

- zero production dependency vulnerabilities at the configured audit level
- zero ESLint errors or warnings
- a clean TypeScript project build
- the complete Vitest and quality-runner test suites
- warning-free clean builds for both web and Electron targets

## Active notes

- `notes/state.md` -- **resume here**: what is shipped, what is next, and working notes for this machine (local/gitignored)
- `notes/grading-merge-plan.md` -- plan to move the grading app (Regrade Tool) into Examazej as "Grade & Analyze", starting with the Electron 45 upgrade (Phase 0); checked issues, the user's decisions, and Codex 005's changes (local/gitignored)
- `notes/questions-page.md` -- design of the Questions page (UI tag editor, shipped in 1.9.0) and the user's decisions D1-D16 (local/gitignored)
- `channels/` -- correspondence with Codex as external reviewer; protocol and index in `channels/README.md` (local/gitignored)

## File Reference

| Task | Where to look |
|------|--------------|
| Exam generation | `src/lib/core/*.ts` |
| LaTeX output | `src/lib/core/latex.ts` |
| Input parsing | `src/lib/parsers/*.ts` |
| Template generation | `src/lib/generators/*.ts` |
| Question tags | `src/lib/utils/tag-validator.ts` |
| Page count warnings | `src/lib/utils/page-count-analyzer.ts` |
| Logging | `src/lib/utils/logger.ts` |
| UI components | `src/components/ui/*.tsx` |
| Pages | `src/pages/*.tsx` |
| Types | `src/lib/types.ts` |

---

**End of CLAUDE.MD**
