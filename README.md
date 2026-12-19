# Examazej — Multiple-Choice Exam Randomizer

**Examazej** creates multiple randomized versions of multiple-choice exams from LaTeX, CSV, or Excel templates. Questions and answer options are shuffled deterministically (seed-based and reproducible), entirely client-side in the browser — no accounts, no servers. Built for educators who need exam integrity without the complexity.

Its second part, **Grade & Analyze**, takes over when the grading center returns the results: it re-grades the exam with a corrected answer key and analyzes every question and option across the versions.

![Examazej](https://img.shields.io/badge/Status-Production-green) ![LaTeX](https://img.shields.io/badge/LaTeX-Supported-blue) ![React](https://img.shields.io/badge/React-18.3-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)

## 🎯 Key Features

- **Multiple Input Formats**: Support for LaTeX, Excel (.xlsx), and CSV formats - choose what works best for you
- **Smart Randomization**: Generate unlimited exam versions with shuffled questions and options
- **LaTeX Integration**: Professional typesetting with full LaTeX support including mathematical notation
- **Excel/CSV Support**: Easy-to-use templates with LaTeX math ($...$) support in cells
- **Answer Keys**: Automatic generation of answer keys for each version
- **Question Groups**: Organize questions into balanced groups for structured randomization
- **Three Grouping Modes**: Standard, Parentheses (dependent questions), and Square Brackets (topic-based shuffling)
- **Multiple Question Types**: Support for regular, fixed, fixed-position, fixed-options, open-ended, separate-page, and image questions, with an explicit correct-answer tag and options that keep their letter while the rest shuffle (e.g. "None of the above")
- **Questions Page**: Review every question as it will print and change its tags (place, option order, pinned options, correct answer, own page) without editing the file
- **Page Count Variation Warnings**: Smart detection and warnings when different exam versions have different page counts, preventing exam hall confusion
- **Cover Pages**: Optional individual or master cover pages
- **Version Tracking**: CSV mapping of question distribution across versions
- **Grade & Analyze**: re-grade with a corrected key, and item analysis across versions (difficulty, discrimination, point-biserial, distractor efficiency, KR-20), reading the Exam Package's `_mapping.csv` or `_options_mapping.csv` as they are
- **Private and Local**: no accounts; exams and grading files are read on your computer and never uploaded
- **Windows Desktop App**: the same app, fully offline, with automatic updates
- **Overleaf Compatible**: Direct import to Overleaf for compilation

## 🚀 Quick Start

### Prerequisites

- Node.js 26 (named in `.nvmrc`) and npm 12, the npm the lock file is written with (the release check requires it)

### Installation

```sh
# Clone the repository
git clone https://github.com/mmogib/examazej.git

# Navigate to project directory
cd examazej

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:8080` to access the application.

## 📖 How to Use

1. **Choose Format & Download Template**: Select LaTeX, Excel, or CSV format and download a pre-filled template
2. **Edit Template**: Add your questions using your preferred editor (Overleaf, Excel, VS Code, etc.)
3. **Upload Template**: Upload your completed template file (.tex, .xlsx, or .csv)
4. **Configure Settings**: Set exam details (course name, date, number of versions, etc.)
5. **Review Questions**: Check each question and change its tags or answer if needed (or press "Generate now" on the settings page to skip this)
6. **Generate Exams**: Click generate to create randomized versions
7. **Download**: Get a complete LaTeX document with all versions and answer keys
8. **Compile**: Open in Overleaf or compile locally with LaTeX

### Grade & Analyze

Switch to it with the header's "Grade & Analyze" button (`/grade`). Its progress (the students' file, an applied key, an accepted mapping file, the current step) is kept on this computer after a reload or a restart; edits not yet applied, the points and the computed results are not.

1. **Upload Data**: the students' answers as the grading center returns them (.xls, .xlsx, .csv, .txt), with one answer-key row per version
2. **Re-grade** (optional): correct the key, set the points, and download the re-graded file and the grades
3. **Item Analysis** (optional): the Exam Package's `_mapping.csv` (Question Map) or `_options_mapping.csv` (Options Matrix)
4. **Results**: statistics per question and per version, and the full item analysis, each with an Excel download

### Template Formats

#### LaTeX Format (Advanced)
Questions and options are marked with `%{#q}...%{/q}` and `%{#o}...%{/o}`; tags go between `\item` and `%{#q}`:

```latex
\begin{enumerate}
\item %{#correct:B}
%{#q}What is $2 + 2$?%{/q}
\begin{enumerate}
\item %{#o}Three%{/o}
\item %{#o}Four%{/o}
\item %{#o}Five%{/o}
\end{enumerate}
\end{enumerate}
```

- `%{#correct:X}` gives the correct option; without it the answer is A
- `%{#fixed}`, `%{#fixed-position}`, `%{#fixed-options}` lock the question's position and/or its option order
- `%{#fixed-options:E}` keeps option E as E in every version while the others shuffle
- `%{#separate-page}` puts the question on its own page

#### Excel Format
Four sheets: Settings, Instructions, Preamble, Questions
- Easy to edit in Excel or Google Sheets
- Supports LaTeX math in cells: `$x^2 + y^2 = z^2$`
- Questions sheet has columns: Question Text, Option A-E, Correct, Tags (no options = open-ended)

#### CSV Format
Four sections marked with `# settings`, `# instructions`, `# preamble`, `# questions`
- Plain text format for version control
- Supports LaTeX math: `$\int x dx$`
- Easy to edit in any text editor

See the in-app documentation for complete template format details.

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **UI**: shadcn/ui, Tailwind CSS, Radix UI
- **Document Processing**: Custom LaTeX/CSV/Excel parsers (ExcelJS); Grade & Analyze reads .xls/.xlsx/.csv with SheetJS
- **State Management**: TanStack Query (React Query)
- **Form Handling**: React Hook Form + Zod validation
- **Rich Text**: TipTap editor with KaTeX math rendering
- **Routing**: React Router 7
- **Desktop**: Electron (Windows), electron-builder (per-user NSIS installer), electron-updater
- **Testing**: Vitest

## 📁 Project Structure

```
examazej/
├── electron/             # Desktop app: main process and preload
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── layout/       # Header, Footer
│   │   └── ui/           # shadcn/ui components
│   ├── pages/            # Page components (Landing, Start, Details, Questions, Results, etc.)
│   ├── grading/          # Grade & Analyze: the wizard and its steps
│   ├── lib/              # Core logic
│   │   ├── core/         # Exam generation (parser, LaTeX, RNG)
│   │   ├── parsers/      # CSV & Excel parsers
│   │   ├── generators/   # Template generators (LaTeX, CSV, Excel)
│   │   ├── grading/      # Grade & Analyze logic (reading files, grading, item analysis)
│   │   ├── types.ts      # TypeScript definitions
│   │   └── utils/        # Utility functions (logger, etc.)
│   ├── hooks/            # Custom React hooks
│   └── assets/           # Bundled static assets
└── public/               # Static files (served at /)
```

## 🔐 Security Features

- **Client-side processing**: no accounts and no server; exams and grading files never leave the computer
- **Desktop app**: blocks every outside request except the update check, with a strict page security policy
- **Dependencies**: the release check requires an audit with zero vulnerabilities, and only reviewed packages may run install scripts (see `docs/dependency-notices.md`)

## 🚀 Deployment

The web app deploys from `main` (Netlify). `./scripts/release.sh` runs the release check, then tags
and pushes; the tag makes GitHub Actions build the Windows installer and publish it for the
desktop app's automatic updates.

### Manual Deployment

```sh
# Build production bundle
npm run build

# Preview production build
npm run preview

# Deploy dist/ folder to your hosting service
```

### University Server (KFUPM, Django)

The university server's Django app serves the built files from `/static/frontend/`, so it
needs its own build:

```sh
npm run build:django    # writes dist/ with every file under /static/frontend/
```

Hand the `dist/` folder to the server's admin. The release check (`npm run verify:release`)
builds this version too.

## 🤝 Contributing

This project is actively maintained. For questions or suggestions:

1. Open an issue in the repository
2. Contact the development team
3. Submit a pull request with improvements

## 📝 Development Workflow

### Local Development

```sh
npm run dev             # Start development server
npm run build           # Build the web application
npm run build:desktop   # Build the shared application for Electron
npm run build:django    # Build for the KFUPM university server (Django)
npm run preview         # Preview the web production build
npm run verify:release  # Run the complete pre-release quality gate
```

`npm run verify:release` is the canonical verification command. It audits production
dependencies, requires zero ESLint warnings, checks TypeScript, runs all tests, and
performs clean web and desktop builds. The release script runs this command before
any version, tag, merge, or push operation.

## 📄 License

This project is proprietary software for academic use.

## 🆘 Support

For technical support or questions:

- Review the in-app Documentation page
- Check its troubleshooting section
- Open an issue in the repository

---

**Built with ❤️ for educators worldwide**
