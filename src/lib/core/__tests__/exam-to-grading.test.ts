/**
 * The hand-off from making exams to "Grade & Analyze": the `_mapping.csv` (Question
 * Map) and `_options_mapping.csv` (Options Matrix) of an Exam Package must be read by
 * the grading parser and agree with the answer keys of the versions as generated.
 * Before the two apps were one, a change to either side could break this unnoticed.
 */
import { describe, expect, it } from "vitest";
import { parseLatexTemplate } from "../parser";
import { buildExamPackage } from "../exam-package";
import { mergeSettingsWithDefaults } from "../settings";
import { generateExamVersions } from "../versioning";
import type { ExamJSON, ExamSettings, GenerationState, Question } from "../../types";
import {
  buildCorrectAnswersMap,
  computeComprehensiveItemAnalysis,
  computeResults,
  getAllQuestionCols,
  normalizeItemAnalysis,
  parseWideFormat,
  readCSVFileWithDetection,
  validateCorrectAnswers,
} from "@/lib/grading/excel-utils";
import type { ExamRow, ItemAnalysisRow } from "@/lib/grading/types";
import { makeFile, mapCodesByPosition } from "@/lib/grading/__tests__/helpers";

const BEGIN = "\\begin{enumerate}";
const END = "\\end{enumerate}";
const mcq = (text: string, tags: string[], options: number) => [
  "\\item",
  ...tags,
  `%{#q}${text}%{/q}`,
  BEGIN,
  ...Array.from({ length: options }, (_, i) => `\\item %{#o}${text} option ${i + 1}%{/o}`),
  END,
];

// All three group modes, locks, a pin, four- and five-option questions, answers A-E.
const TEMPLATE = [
  "%{#setting}",
  "%app_version=1.9.1",
  "%groups=2,(3),[3],2",
  "%numberofvestions=4",
  "%{/setting}",
  BEGIN,
  ...mcq("Q1", ["%{#correct:B}"], 4),
  ...mcq("Q2", ["%{#fixed}", "%{#correct:D}"], 5),
  ...mcq("Q3", ["%{#correct:A}"], 4),
  ...mcq("Q4", ["%{#fixed-position}", "%{#correct:E}"], 5),
  ...mcq("Q5", ["%{#fixed-options}", "%{#correct:C}"], 4),
  ...mcq("Q6", ["%{#correct:C}"], 5),
  ...mcq("Q7", ["%{#fixed-options:D}", "%{#correct:D}"], 4),
  ...mcq("Q8", ["%{#correct:B}"], 4),
  ...mcq("Q9", ["%{#correct:A}"], 5),
  ...mcq("Q10", ["%{#correct:D}"], 4),
  END,
].join("\n");

type Numbering = ExamSettings["code_numbering"];

/** The Exam Package's mapping files and the generated versions, for one seed. */
function examPackage(seed: string, numbering: Numbering) {
  const template = parseLatexTemplate(TEMPLATE);
  const settings = { ...mergeSettingsWithDefaults(template.settings), code_numbering: numbering } as ExamSettings;
  const questions = template.questions.map((q, i) => ({ ...q, group: 1, order: i + 1 })) as Question[];
  const exam = { name: "master", ordering: null, preamble: "", questions, kept_in_one_page: [] };
  const { versions, mappings } = generateExamVersions(questions, settings, seed);
  const state: GenerationState = { settings, questions, versions, mappings, seed };
  const examData: ExamJSON = { setting: settings, exam, options_order: {} };
  return { files: buildExamPackage(examData, state, true), versions };
}

const LETTERS = "ABCDE";

/**
 * Student data as the grading center returns it, with codes 1..4: per version a
 * solution row holding the key printed on that version, a student who answers every
 * question right and one who always marks A.
 */
function gradingCenterRows(versions: { questions: Question[] }[]): ExamRow[] {
  const rows: ExamRow[] = [];
  versions.forEach((version, v) => {
    const code = String(v + 1);
    const key = version.questions.map((q) => LETTERS[q.choices[1] as number]);
    const row = (ID: string, answers: string[]): ExamRow => {
      const r: ExamRow = { ID, Code: code };
      answers.forEach((a, i) => (r[String(i + 1)] = a));
      return r;
    };
    rows.push(row("0", key), row(`${code}01`, key), row(`${code}02`, key.map(() => "A")));
  });
  return rows;
}

/** Step 3: read an item-analysis file and parse it in the format detected. */
async function readItemAnalysis(content: string, name: string) {
  const detection = await readCSVFileWithDetection(makeFile(content, name));
  const rows: ItemAnalysisRow[] =
    detection.format === "WIDE"
      ? parseWideFormat(detection.data, detection.columns)
      : normalizeItemAnalysis(detection.data, detection.format === "OLD" ? "OLD" : "NEW");
  return { format: detection.format, rows };
}

/** Master question 5 has four options, all locked: its true permutation is ABCD. */
const LOCKED_FOUR_OPTIONS = 5;

/**
 * KNOWN DIFFERENCE (found 2026-12-19, decision pending): `_mapping.csv` writes the
 * permutation of a question whose options are all locked as "ABCDE", whatever its
 * option count, so Grade & Analyze counts a fifth option, never chosen, for a locked
 * four-option question. `_options_mapping.csv` is right. This puts the true one back.
 */
function withTruePermutations(rows: ItemAnalysisRow[]): ItemAnalysisRow[] {
  return rows.map((r) =>
    r.order_in_master === LOCKED_FOUR_OPTIONS && r.permutation === "ABCDE" ? { ...r, permutation: "ABCD" } : r
  );
}

describe("an Exam Package's mapping files in Grade & Analyze", () => {
  it("KNOWN: a locked four-option question gets the permutation ABCDE in _mapping.csv", async () => {
    const { files } = examPackage("hand-off-1", "NUMERIC");
    const { rows } = await readItemAnalysis(files.mapping, "exam_mapping.csv");
    const locked = rows.filter((r) => r.order_in_master === LOCKED_FOUR_OPTIONS);
    expect(locked.map((r) => r.permutation)).toEqual(["ABCDE", "ABCDE", "ABCDE", "ABCDE"]);
    const matrix = await readItemAnalysis(files.optionsMapping, "exam_options_mapping.csv");
    const lockedInMatrix = matrix.rows.filter((r) => r.order_in_master === LOCKED_FOUR_OPTIONS);
    expect(lockedInMatrix.map((r) => r.permutation)).toEqual(["ABCD", "ABCD", "ABCD", "ABCD"]);
  });

  for (const numbering of ["ALPHA", "NUMERIC", "ROMAN"] as const) {
    for (const seed of ["hand-off-1", "2026-final"]) {
      it(`are read, and agree with the printed keys (${numbering} versions, seed ${seed})`, async () => {
        const { files, versions } = examPackage(seed, numbering);
        const exam = gradingCenterRows(versions);

        const questionMap = await readItemAnalysis(files.mapping, "exam_mapping.csv");
        const optionsMatrix = await readItemAnalysis(files.optionsMapping, "exam_options_mapping.csv");
        expect(questionMap.format).toBe("NEW");
        expect(optionsMatrix.format).toBe("WIDE");
        expect(questionMap.rows).toHaveLength(4 * 10);
        expect(optionsMatrix.rows).toHaveLength(4 * 10);

        const fromMap = mapCodesByPosition(questionMap.rows, exam);
        const fromMatrix = mapCodesByPosition(optionsMatrix.rows, exam);
        // The Correct column matches the key printed on every version
        expect(validateCorrectAnswers(fromMap, exam)).toBeNull();
        expect(validateCorrectAnswers(fromMatrix, exam)).toBeNull();

        // Both files describe the same exam: the same full item analysis, once the
        // known difference below is taken out
        const analysis = computeComprehensiveItemAnalysis(exam, withTruePermutations(fromMap), 10);
        expect(computeComprehensiveItemAnalysis(exam, fromMatrix, 10)).toEqual(analysis);
        expect(analysis.itemStatistics).toHaveLength(10);

        // Grading with the key gives the right students full marks
        const qCols = getAllQuestionCols(exam).slice(0, 10);
        const grades = computeResults(exam, qCols, buildCorrectAnswersMap(exam, qCols));
        for (const v of [1, 2, 3, 4]) {
          expect(grades.find((g) => g.ID === `${v}01`)?.Per).toBe(100);
        }
      });
    }
  }
});
