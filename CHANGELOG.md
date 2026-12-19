# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.10.0] - 2026-12-19

### Added

- **Grade & Analyze**: the grading tool, until now the separate Regrade Tool, is part of Examazej, on the web (`/grade`) and in the desktop app. Re-grade an exam with a corrected answer key, and analyze every question and option across its versions (difficulty, discrimination, point-biserial, distractor efficiency, KR-20). It reads the Exam Package's `_mapping.csv` or `_options_mapping.csv` as they are.
- A switch in the header moves between "Make exams" and "Grade & Analyze". Each keeps its work while you use the other, also with the browser's Back and Forward.
- Grading keeps its progress on this computer: the students' file, an applied answer key, an accepted mapping file and the current step are there after a reload and, in the desktop app, after a restart. Edits not yet applied, the points per question and the computed results are not; switching sections keeps everything. A warning shows when the work cannot be saved.
- Documentation: a Grade & Analyze tab, opened first from that section.
- The first version of the grading tool was written in R by Dr. Nasir Abbas (Department of Mathematics, KFUPM).

### Changed

- The Regrade Tool links (header, home page, Start page) open Grade & Analyze in the app. Work in progress at the Regrade Tool's own address is not carried over: load the files again.

### Fixed

- `_mapping.csv`: a question whose options are all kept in order now has its own letters in the Permutation column (`ABCD` for four options). It always said `ABCDE`, so grading tools counted a fifth option, never chosen, and gave that question's distractors a lower score. The exams, answers and answer keys are the same as before for the same file and seed; `_options_mapping.csv` was already right.

### Tests

- The grading tests moved with the code and give the same results. On real exam files, every download (re-graded answers, grades, statistics and the item analysis) matches the Regrade Tool 1.9.1 cell for cell. The Exam Package's mapping files are now read by the grading code in every test run.

## [1.9.1] - 2026-12-19

### Changed

- Desktop app: Electron 45.8.2 (was 43; Chromium 156) and electron-updater 6.8.12.

### Fixed

- Web: opening a page's address directly (for example `/download` or `/app`, from a shared link, a bookmark or a page refresh) showed "Page not found"; it now opens the page.

### Security

- 21 dependency advisories published since 1.9.0 are resolved: by updates, and by raising packages to fixed versions (`semver`, `tar`, `unzipper`, `@electron/asar`, `archiver`, `rimraf`, `minimatch`). The packages raised to new major versions are used only by build targets this project does not make (Mac, Squirrel, Linux) and by ExcelJS's streaming mode, which the app does not use. `npm audit` reports 0 vulnerabilities.

### Tests

- The desktop build was checked as an installed app on Electron 45.8.2: it updated itself from a test version to the published 1.9.0; requests to outside sites are blocked; the page's security policy is in place.

## [1.9.0] - 2026-11-25

### Added

- **Questions page**, between Details and Results: each question as it will print (an approximate preview), one at a time, with a group navigator whose question chips jump to that question, filters (all, tagged, changed, with notes) and Prev / Next in exam order. Change a question's tags without editing the file: keep its place in the group, keep all options in order, pin options, set the correct answer, put it on its own page. Every change is kept as you make it, a dot marks the questions that differ from the uploaded file, and Reset undoes a question. Switching a lock off and on again gives back exactly the uploaded tags, so the versions are the uploaded ones. Edits reach the Exam Package as before (template and session file).
- Details offers **Next: Review questions** and **Generate now** (skips the Questions page).
- Before generating, changed answers are listed for confirmation ("Q3: B → D"), on both routes; the same list is not asked again.
- An answer the file did not state (a pinned question without `%{#correct:X}`, or an answer taken from the letter of an old `%{#fixed-options:X}`) keeps its note until it is set or confirmed with "Answer X is correct"; the confirmation is saved in the session file.
- A file made with an older Examazej (no `app_version`) gets a warning at the top of the Details page, and a reminder on the Results page: exams made from it now may not be the ones printed back then, even with the same seed (the shuffle itself changed in 1.5.1, and the way tags are read in 1.8), so those are graded with the answer key printed with them. Making new exams from such a file is not affected.
- Documentation: "Grading exams made with an older Examazej", with a ready prompt for an AI assistant that turns an old exam PDF into the `_mapping.csv` the Regrade Tool reads. It keeps each version's name exactly as printed (A, 1 or II) and tells the assistant to leave an option it cannot match empty rather than guess.

### Changed

- The notes about questions on the Details page are worked out from the questions as they are now, so they follow the edits made on the Questions page. Notes about the file itself (version stamp, redundant or ignored tags) are unchanged.
- An old `%{#fixed-options:X}` gets one short note: it now keeps only option X in place, and "Keep all options in order" on the Questions page keeps them all in order. Notes speak of "an older Examazej" instead of version numbers or dates.
- Documentation (header button and desktop Help menu) opens over the current step and returns to it, keeping Details' unsaved settings and the Questions page's place. Results' Back returns to the page it was opened from.

### Removed

- The notes that said how the exams of a file made before v1.8 differ from the ones made then (for `%{#fixed-options:X}`, and for `fixed` in a `(n)` group), and the red warning box 1.8 put above the answer key of such a file. They suggested that old exams can be made again by changing tags, which is not so: exams from releases before 1.5.1 shuffled differently. The one warning on the Details page replaces them. The exams, answer keys and mapping files themselves are unchanged.

### Fixed

- CSV files: quote characters in question and option text were dropped (`"Interpret ""a,b""."`, as Excel and Google Sheets save it, was read as `Interpret a,b.`). Doubled quotes are now read as one quote, and the CSV template writer doubles them.
- One group, one question in a group and one version are counted in the singular ("1 group", "Group 5: 1 question", "1 variation", "1 exam version").

### Tests

- A compatibility check: an exam of every kind (LaTeX, CSV, Excel, session file), made for an older Examazej and made by 1.8.4, generated in four group settings and three seeds. Every file gives exactly the versions, answers, mapping files and documents of 1.8.4, with the version stamps left out of the comparison (so the check passes before and after the version number changes), and its Exam Package reopens to the same question text, options and answers.

## [1.8.4] - 2026-11-24

### Changed

- Dependencies updated within their current major versions: Electron 43.8.12 (Chromium security fixes for the desktop app), electron-updater 6.8.11, Vite 6.4.6, React Router 7.18.6, TipTap 3.35.0, TypeScript 5.9.3, ESLint 9.39, Radix UI, TanStack Query, React Hook Form and others. `npm audit` reports 0 vulnerabilities.
- Builds use Node 26, named in `.nvmrc`: the GitHub workflows read it, and so does Netlify.

### Fixed

- A template downloaded from the Exam Package wrote a question tagged `fixed-position` and `fixed-options` as `fixed`. Inside a `(n)` group the two shuffle differently, so re-uploading that template gave different versions and answer keys than the exam it came from. The two tags are now written back as they were. (Since v1.8.0.)
- When two questions had exactly the same wording, the mapping file and the answer key page gave both the first one's master number, and the options mapping was wrong for the second. Questions are now identified by their place in the exam, not by their text; shuffles are unchanged. (Since v1.0.0.)
- A session file saved before v1.8 did not get the old-file warnings: a `fixed` question inside a `(n)` group, whose options v1.7 shuffled by mistake, now gets the same Details note and red answer-key warning as when it comes from a template. (Since v1.8.0.)

## [1.8.3] - 2026-11-06

### Added

- `npm run build:django` builds the app for the KFUPM university server, whose Django app serves it from `/static/frontend/`. The release check builds it too and rejects it if its files would load from the wrong place.

### Changed

- GitHub Actions: `actions/checkout` and `actions/setup-node` updated to v5 (v4 targeted the deprecated Node 20). The Quality workflow (pull requests, pushes to `new-feat`) now installs with npm 11 like the installer build; with npm 10 it would have failed the same way.

### Fixed

- The Examazej logo on the Download page did not load when the app is served from a sub-folder, as on the KFUPM university server.

## [1.8.2] - 2026-11-06

First 1.8 release with a Windows installer: desktop users update from 1.7.0 directly to 1.8.2. The new features are listed under 1.8.0.

### Fixed

- The v1.8.1 Windows installer was not built either: launched by the build server's npm 10 (`npx npm@11 ci`), npm 11 received the `.npmrc` install-script allowlist as an environment setting and refused it. The build now installs npm 11 itself and runs a plain `npm ci`, and the release check runs that same clean install directly with this machine's npm, which must be the build server's version (npm 11).

## [1.8.1] - 2026-11-06

### Fixed

- The v1.8.0 Windows installer was not built: the build server's npm 10 rejected the lock file written by npm 11 (they read the nested `overrides` in package.json differently), so v1.8.0 shipped on the web only. The installer build now uses npm 11, and the release check first runs a clean install with that npm, so a lock file it would reject stops the release before anything is pushed. This fix was incomplete; see 1.8.2.

## [1.8.0] - 2026-11-06

### Added

- `%{#correct:X}` LaTeX tag: sets the correct option (A-E) on any multiple-choice question, with or without other tags. Without it, the first option is correct, as before.
- `fixed-position` tag (LaTeX, CSV, Excel): keeps a question's place within its group while its options still shuffle. `fixed` keeps its meaning (position and options).
- `%{#fixed-options}` now works without a letter.
- Options kept in place: `%{#fixed-options:E}` keeps option E as E in every version while the other options shuffle (for "None of the above" and similar). Several letters go together, e.g. `%{#fixed-options:DE}`. Works in LaTeX, CSV and Excel, in every group mode, and can be combined with `fixed-position`. Pinning never changes how any other question is shuffled for the same seed.
- `app_version` in the settings of every template the app writes (LaTeX, CSV, Excel) and in the session JSON, so each file is read by the rules of the version that made it. A file without it is read as one made before v1.8. A file from a newer app gets a note to update; the Details summary shows which version made the file; generated exams start with a `% Made with Examazej` comment.
- Non-blocking import notes: ignored tags, older files, and other things worth checking are listed on the Details page. Pinned questions get two notes: one when the answer is a pinned option (it has the same letter in every version), and one when a pinned question has no `%{#correct:X}` (its answer is A).

### Changed

- **`%{#fixed-options:X}` has a new meaning.** Before v1.8 it kept all options in order and made X the answer; it now keeps only option X in place. Files made before v1.8 (no `app_version`) still take the answer from the letter when there is no `%{#correct:X}`. Because those questions' other options now shuffle, every version made from such a file differs from the versions made before v1.8 with the same seed, in all questions. One note on the Details page lists those questions and the answers taken from the letters, and a red warning box on the answer key page says the key differs from keys made before v1.8. Both explain that replacing `%{#fixed-options:X}` with `%{#fixed-options}` and `%{#correct:X}` makes exactly the exams made before v1.8.
- Replaced the unmaintained `react-katex` wrapper with a direct KaTeX renderer in the exam preview. `react-katex` pinned KaTeX 0.16 and blocked the security update.
- Upgraded the unused-but-declared `@hookform/resolvers` to 5.x so it stays compatible with Zod 4.
- Combining `fixed` with `fixed-options` (or `fixed-position`) is now a redundancy note instead of an error, in every format.
- Downloaded templates (LaTeX, CSV, Excel) write each question's lock tags in a standard form and, in LaTeX, `%{#correct:X}` on every multiple-choice question, so a re-uploaded template reproduces the same versions for the same seed. The template's built-in examples teach the new tags.
- Badges on the Results page and in the preview show the question's lock tags (Fixed, Fixed Position, Fixed Options, "Option E fixed"); the Fixed Options badge no longer shows the answer letter.
- The Template Features list in the template dialog shows the current tags; the CSV/Excel list no longer mentions a Type column, which the templates no longer have.

### Fixed

- Invalid LaTeX in the exam preview now shows the highlighted raw source as intended; the previous error fallback could never trigger.
- The answer key's MASTER column showed "A" for CSV/Excel questions whose answer was another letter; it now shows the real answer.
- The LaTeX template in the Exam Package (and the Overleaf "Template" button) lost the correct answer of CSV/Excel questions whose answer was not "A"; re-uploading it marked the first option correct.
- A `fixed` question inside a `(n)` group had its options shuffled. Its options are now locked; every other question in such exams keeps the exact same shuffle for the same seed. For files made before v1.8 that question's answers differ from the old answer keys, so a note on the Details page and the red warning on the answer key page say so; using `fixed-position` instead of `fixed` there makes exactly the exams made before v1.8.
- CSV/Excel error messages named the wrong question ("Question row 2: Question 2" for the first question) and stopped at the first bad row. They now name the question and its line in the CSV file or row in the Questions sheet, list every bad row at once, and quote tags as written (`fixed-options:F`, not `fixed-options:f`). LaTeX messages also keep the letters as written.
- A tag written after an open-ended question (for example the next question's `%{#fixed}`) was applied to the open-ended question instead of the next one.
- LaTeX tags that were silently ignored now work or report an error: lowercase answer letters, capitalised tag names, several tags on one line, and tags on the `\item` line now work; an answer letter beyond the question's options and any unreadable `%{#...}` line are now errors.
- Open-ended questions showed "@" in the answer key's version columns and were counted as "A" answers on the answer counts page; they now show "--" and are not counted.

### Security

- Cleared every known dependency vulnerability, production and development (`npm audit` reports 0): upgraded KaTeX to 0.19.1, Zod to 4.6.7, and Vitest to 4.1.12; refreshed transitive packages; and added reviewed `overrides` for `postcss-selector-parser` and `minimatch` (see `docs/dependency-notices.md`).

## [1.7.0] - 2026-09-08

### Added

- Optional, editable Academic Integrity Pledge on student-version cover pages, enabled by default and preserved across LaTeX, CSV, Excel, JSON, web, and desktop workflows.
- A strict `npm run verify:release` quality gate covering production dependency audit, zero-warning lint, TypeScript checks, the complete test suite, and clean web and desktop builds.
- A Windows CI quality workflow for pushes to `new-feat` and pull requests targeting `new-feat` or `main`.

### Changed

- Upgraded Tiptap to 3.31.3 and React Router to 7.18.3 to remove known production dependency vulnerabilities.
- Deferred ExcelJS loading until spreadsheet import or export is used, keeping it out of the initial application preload path.
- Pinned approvals for the three reviewed dependency install scripts and documented deprecation notices that remain in the latest ExcelJS and Electron packaging dependency trees.
- The release script now requires the complete quality gate to pass before it calculates or creates a release version.

### Fixed

- Removed TypeScript and ESLint errors and warnings, including unsafe parser types and stale component exports.
- Removed web and desktop production-build warnings while retaining a single shared application codebase for both targets.

## [1.5.0] - 2026-01-06

### Added
- **Square Bracket [5] Grouping Syntax**
  - New grouping mode: `[5]` shuffles group position AND questions within the group
  - Three distinct grouping modes now available:
    1. Standard `5`: Group position fixed, questions shuffle within, options shuffle
    2. Parentheses `(5)`: Group shuffles position, questions keep order, options shuffle
    3. Square Brackets `[5]`: Group shuffles position, questions shuffle within, options shuffle
  - Full support for mixed grouping: `5,(10),[15],20` - all combinations work together
  - Use cases: `(5)` for dependent questions, `[5]` for topic-based grouping with question shuffling
  - UI preview shows mode labels for each group type
  - Documentation updated with three-mode system
- **Comprehensive Test Suite (Priority 1)**
  - New test files created:
    - `src/lib/core/__tests__/rng.test.ts` (33 tests): Deterministic RNG, shuffle correctness, statistical properties
    - `src/lib/core/__tests__/parser.test.ts` (15 tests): LaTeX parsing, tag validation, edge cases
    - `src/lib/core/__tests__/latex.test.ts` (22 tests): Document generation, cover page, page counts, separate-page handling
  - Enhanced `versioning.test.ts` with bracket format tests (21 total tests)
  - Complete `settings.test.ts` coverage (51 tests)
  - **Total: 138 tests passing (100%)**
  - **Core business logic coverage: 77.99%** (up from ~3%)
    - `rng.ts`: 94.73% statements, 100% branches, 80% functions
    - `parser.ts`: 81.29% statements, 83.75% branches, 66.66% functions
    - `latex.ts`: 75.46% statements, 88.42% branches, 75% functions
    - `settings.ts`: 100% statements, 100% branches, 100% functions
    - `versioning.ts`: 66.85% statements, 85.96% branches, 60% functions

### Fixed
- Group preview regex in Details page now handles square brackets correctly (line 228)
- File upload validation regex now handles square brackets in group configuration (adapter.ts line 95)
- Parser tests now use correct LaTeX format (`\begin{enumerate}` blocks instead of `%% Question:` markers)
- Test parameter ordering corrected in latex.test.ts (settings, masterExam, versions, mappings)
- Array sort comparator added for numeric sorting in rng.test.ts
- Tag placement in parser tests (tags must be on separate lines after `\item`)

### Changed
- `GroupConfig` type now has two boolean flags: `shuffleGroupPosition` and `shuffleQuestionsWithin`
- Versioning logic updated to parse and handle three grouping modes
- Documentation page reorganized with "Three Shuffling Modes" section

## [1.4.0] - 2026-01-05

### Added
- **Page Count Variation Detection & Warnings**
  - Per-version page count calculation (each shuffled version calculates its own total pages)
  - Smart detection when different exam versions have different total page counts
  - 3-layer warning system:
    1. LaTeX comment block at top of .tex file with distribution and recommendations
    2. Prominent alert banner on Results page showing affected versions
    3. Confirmation modal dialog before download requiring user acknowledgment
  - Smart recommendation engine that analyzes exam structure and suggests fixes
  - New utility: `src/lib/utils/page-count-analyzer.ts`
- **Unified Tag Validation System**
  - Shared tag validator across all input formats (LaTeX, CSV, Excel)
  - Conflict detection (prevents combining 'fixed' + 'fixed-options' tags)
  - Normalized tag handling (lowercase, trim, deduplication)
  - Context-aware error messages with question numbers and line numbers
  - New utility: `src/lib/utils/tag-validator.ts`
  - Valid tags: `fixed`, `fixed-options`, `separate-page`
- **Enhanced LaTeX Generator**
  - New return type `GenerateLatexResult` with content and page count warning
  - Warning comment blocks automatically added to generated .tex files
  - Results page displays page count warnings with recommendations

### Changed
- **BREAKING**: Question types are now **inferred** (MCQ vs Open-Ended based on presence of options)
- **BREAKING**: Removed "Type" column from CSV/Excel formats - use "Tags" column only
- Parser tag regex now uses negative lookahead to exclude question/option markers
- CSV/Excel parsers updated to use Tags column exclusively
- CSV/Excel template generators updated to remove Type column
- Documentation page updated to reflect tag-based system
- LaTeX parser collects all tag validation errors and reports them together

### Fixed
- **Critical**: Parser tag regex was incorrectly matching question markers (`%{#q}`) as tags, causing "No questions found" error
- Invalid `fixed-options` tag format (without correct answer letter) now shows proper error message
- Page count headers now show accurate "Page X of Y" for each shuffled version
- Tag validation errors include helpful context (question number, line number, format)

## [1.3.0] - 2026-01-02

### Added
- **CSV Input Format Support**
  - Parse CSV files with 4 sections: settings, instructions, preamble, questions
  - Section-based format with `# settings`, `# instructions`, `# preamble`, `# questions` markers
  - Strict validation with detailed error messages including line numbers
  - LaTeX math support in CSV cells using `$...$` syntax
- **Excel Input Format Support**
  - Parse Excel (.xlsx) files with 4 sheets: Settings, Instructions, Preamble, Questions
  - Sheet names are case-insensitive for flexibility
  - Key-value settings format in Settings sheet
  - LaTeX math support in Excel cells
- **CSV Template Generator**
  - Download pre-filled CSV templates with user metadata
  - Plain text instructions (one per line)
  - Automatic conversion to LaTeX format on upload
- **Excel Template Generator**
  - Download pre-filled Excel templates with user metadata
  - 4 sheets with examples and proper formatting
  - Plain text instructions in Instructions sheet
- **Template Dialog Enhancements**
  - Multi-format support (LaTeX, CSV, Excel)
  - Format-specific help text and options
  - Conditional rendering of format-specific toggles
- **File Upload Preview**
  - Preview card showing parsed data after upload
  - Display question count, course code, exam name
  - Shows instructions and preamble status
- **Adapter Pattern**
  - Seamless conversion of CSV/Excel data to LaTeX format
  - Zero impact on existing LaTeX functionality
  - Automatic wrapping of instructions in LaTeX environments
- **Documentation**
  - CSV format documentation with examples
  - Excel format documentation with 4-sheet structure
  - Search support for CSV/Excel keywords
  - Template download instructions

### Fixed
- Image question toggle now only shows for LaTeX format (hidden for CSV/Excel)
- Template generators now use requested question count instead of hardcoded examples
- Error state clears when file is removed from upload
- Same filename can be re-uploaded after fixing errors (file input value reset)
- CSV/Excel instructions now properly wrapped in `\begin{enumerate}\begin{normalsize}...\end{normalsize}\end{enumerate}` environments
- Default instructions used when CSV/Excel has no instructions section

### Changed
- Template dialog now supports three formats instead of one
- File upload component accepts `.tex`, `.csv`, `.xlsx`, `.json` files
- `generateTemplate()` function signature updated with format as first parameter
- Start page UI reorganized with three template download sections

## [1.2.1] - 2025-12-30

### Added
- Safe logger utility with environment-based logging
- Scoped loggers for modules (SETTINGS, START_PAGE, TEMPLATE_DIALOG)
- Performance timing with `logger.time()`
- Grouped logs with `logger.group()`

### Changed
- Template dialog collects user metadata (coursecode, examname, examdate, term)
- Seed generation uses user-provided metadata instead of hardcoded defaults
- `generateTemplateSettings()` uses config object pattern instead of positional parameters

## [1.2.0] - 2025-12-XX

### Added
- Custom JWT-based authentication via Hono API
- Airtable backend for user management

### Removed
- Supabase authentication entirely
- All Supabase-related dependencies and files

## [1.1.0] - 2025-XX-XX

### Added
- Initial release with LaTeX template support
- Multiple question types (regular, fixed, fixed-options, open-ended, separate-page, image)
- Question groups with shuffle control
- Deterministic seed-based randomization
- Answer key generation
- Version tracking with CSV mapping
- Overleaf integration

---

## Version Guidelines

- **MAJOR** version (X.0.0) - Incompatible API changes
- **MINOR** version (1.X.0) - New features, backward compatible
- **PATCH** version (1.2.X) - Bug fixes, backward compatible

[Unreleased]: https://github.com/mmogib/examazej/compare/v1.8.4...HEAD
[1.8.4]: https://github.com/mmogib/examazej/compare/v1.8.3...v1.8.4
[1.8.3]: https://github.com/mmogib/examazej/compare/v1.8.2...v1.8.3
[1.8.2]: https://github.com/mmogib/examazej/compare/v1.8.1...v1.8.2
[1.8.1]: https://github.com/mmogib/examazej/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/mmogib/examazej/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/mmogib/examazej/compare/v1.6.5...v1.7.0
[1.5.0]: https://github.com/yourusername/exam-shuffler/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/yourusername/exam-shuffler/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/yourusername/exam-shuffler/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/yourusername/exam-shuffler/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/yourusername/exam-shuffler/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/yourusername/exam-shuffler/releases/tag/v1.1.0
