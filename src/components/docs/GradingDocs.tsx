import type { ReactNode } from "react";
import {
  BarChart3,
  Calculator,
  FileSpreadsheet,
  HelpCircle,
  ListChecks,
  RefreshCw,
  Upload,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GRADING_DOCS_SEARCH } from "@/components/docs/grading-docs-search";

interface GradingDocsProps {
  /** Whether a card with these search words is shown (all are, without a search). */
  show: (keywords: string) => boolean;
  /** The text with the search term marked. */
  highlight: (text: string) => ReactNode;
}

const Th = ({ children }: { children: ReactNode }) => (
  <th className="text-left font-semibold p-2 border-b">{children}</th>
);
const Td = ({ children }: { children: ReactNode }) => <td className="p-2 border-b align-top">{children}</td>;

/** The Documentation tab of "Grade & Analyze" (from the Regrade Tool's user guide). */
export function GradingDocs({ show, highlight }: GradingDocsProps) {
  const S = GRADING_DOCS_SEARCH;
  return (
    <div className="grid gap-6">
      {show(S.overview) && (
        <Card className="border-l-4 border-l-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              {highlight("Grade & Analyze")}
            </CardTitle>
            <CardDescription>Re-grade an exam and analyze its questions, once the grading center returns the results</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              Grade &amp; Analyze is the other part of Examazej: switch to it with the buttons at the top of the page.
              It works in four steps:
            </p>
            <ol className="list-decimal ml-6 space-y-1">
              <li>
                <strong>Upload Data</strong> (required): the students&apos; answers, as the grading center returns them.
              </li>
              <li>
                <strong>Re-grade</strong> (optional): correct the answer key and grade again.
              </li>
              <li>
                <strong>Item Analysis</strong> (optional): the exam&apos;s mapping file, so that the answers on every
                version are counted for the right master question.
              </li>
              <li>
                <strong>Results</strong>: statistics for each question and each version, and a full item analysis.
              </li>
            </ol>
            <p>Your files are read on this computer and never uploaded.</p>
            <p>
              <strong>What is kept:</strong> the students&apos; file, a key you applied with Re-grade, an accepted mapping
              file and the step you are on are saved on this computer, so they are still there after a reload (in the
              desktop app, after a restart too). Switching to Make exams and back keeps everything.
            </p>
            <p>
              <strong>What is not kept</strong> after a reload or a restart: letters ticked but not yet applied with
              Re-grade, the points per question, the computed results (compute them again), and a matching screen not yet
              confirmed. <strong>Start Over</strong> removes the saved work. If the work cannot be saved, a warning says
              so.
            </p>
          </CardContent>
        </Card>
      )}

      {show(S.students) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              {highlight("Step 1: the students' answers")}
            </CardTitle>
            <CardDescription>The file the grading center returns</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="list-disc ml-6 space-y-1">
              <li>
                <strong>Files:</strong> Excel (.xls, .xlsx), CSV or tab-separated text (.csv, .txt).
              </li>
              <li>
                <strong>Columns:</strong> a student ID (named for example ID, Student ID or Matric), the version (Code,
                Version, Exam Code or Form Code), and one column per question (1, 2, 3… or Q1, Q2, Q3…). If the columns
                are not recognized, a screen lets you say which is which.
              </li>
              <li>
                <strong>Answer-key rows:</strong> one row per version, with the ID 0 or 000000000 (as the grading center
                writes it) and that version&apos;s code, holding the correct letters. A question with more than one
                accepted answer lists them together, for example ACD.
              </li>
            </ul>
            <p>
              <strong>Download Template</strong> makes a practice file with made-up students, in the grading
              center&apos;s layout (form, ID, Section, Code, questions 1–125), for up to 5,000 students. It can start
              from your exam&apos;s _mapping.csv or _options_mapping.csv, can add scan errors as the grading center
              prints them (X for several marks, @ for an unreadable digit), and also gives the matching Step 3 file and
              the expected results, to compare with what the app computes.
            </p>
          </CardContent>
        </Card>
      )}

      {show(S.regrade) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              {highlight("Step 2: re-grade (optional)")}
            </CardTitle>
            <CardDescription>Correct the answer key and grade again</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="list-disc ml-6 space-y-1">
              <li>
                The answer key of every version is shown. Tick the correct letters; tick more than one if several
                answers are accepted. A question with no answer is highlighted.
              </li>
              <li>
                Set the points per question (5 at first) and click <strong>Re-grade with New Answers</strong>.
              </li>
              <li>
                Download <code>exam-data-regraded.xlsx</code> (the answers file with the corrected key) and{" "}
                <code>student-grades.xlsx</code> (each student&apos;s total and percentage).
              </li>
              <li>
                Steps 3 and 4 use the corrected key. If a mapping file was already loaded and the key changed, load it
                again.
              </li>
              <li>
                <strong>Finish</strong> ends here, <strong>Continue to Item Analysis</strong> goes on, and{" "}
                <strong>Skip</strong> goes on without re-grading.
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      {show(S.mapping) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              {highlight("Step 3: the mapping file (optional)")}
            </CardTitle>
            <CardDescription>Which master question each version&apos;s question is, and how its options were shuffled</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr>
                    <Th>File</Th>
                    <Th>Columns</Th>
                    <Th>What you get</Th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <Td>
                      <strong>Question Map</strong>: the <code>_mapping.csv</code> of an Exam Package
                    </Td>
                    <Td>Version, Version Q#, Master Q#, Permutation, Correct</Td>
                    <Td>Everything, with the full item analysis</Td>
                  </tr>
                  <tr>
                    <Td>
                      <strong>Options Matrix</strong>: the <code>_options_mapping.csv</code> of an Exam Package
                    </Td>
                    <Td>Q, Option, Master_Correct, then two columns for each version</Td>
                    <Td>The same as the Question Map</Td>
                  </tr>
                  <tr>
                    <Td>
                      <strong>Normal</strong>
                    </Td>
                    <Td>Version, Version Q#, Master Q#</Td>
                    <Td>Statistics for each question and version only (the option order is not known)</Td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="list-disc ml-6 space-y-1">
              <li>With other column names, a screen lets you say which column is which.</li>
              <li>
                <strong>Version codes:</strong> if the file names the versions differently from the students&apos; file
                (for example A–D against 1–4, or 5 against 005), a screen suggests which goes with which.{" "}
                <strong>Check it:</strong> a wrong match gives wrong results.
              </li>
              <li>
                The file&apos;s answer key is checked against the answer-key rows of the students&apos; file. If they
                differ, correct the key in Step 2 (when the published key was wrong) or use the right file.
              </li>
              <li>
                For an exam made with an older Examazej, use the answer key printed with it: see Export, &quot;Grading
                exams made with an older Examazej&quot;.
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      {show(S.results) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              {highlight("Step 4: results")}
            </CardTitle>
            <CardDescription>Two analyses, each with an Excel download</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <strong>Cross-Version Analysis:</strong> each master question&apos;s average score and its position in
              every version, and each version&apos;s statistics. Downloads <code>master-question-statistics.xlsx</code>{" "}
              and <code>exam-version-statistics.xlsx</code>.
            </p>
            <p>
              <strong>Comprehensive Psychometric Analysis</strong> (needs a Question Map or an Options Matrix): every
              question and every option. Downloads <code>item-analysis-comprehensive.xlsx</code>, with a Decision Guide
              sheet.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr>
                    <Th>Measure</Th>
                    <Th>Good</Th>
                    <Th>Meaning</Th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <Td>Difficulty (p)</Td>
                    <Td>0.30–0.80</Td>
                    <Td>The share of students who answered correctly</Td>
                  </tr>
                  <tr>
                    <Td>Discrimination (D)</Td>
                    <Td>0.20 or more</Td>
                    <Td>The top 27% of students against the bottom 27%</Td>
                  </tr>
                  <tr>
                    <Td>Point-biserial (r_pb)</Td>
                    <Td>0.20 or more</Td>
                    <Td>How answering correctly goes with the rest of the score (the total without this question)</Td>
                  </tr>
                  <tr>
                    <Td>Distractor efficiency</Td>
                    <Td>75% or more</Td>
                    <Td>The share of wrong options that at least 5% of the students chose</Td>
                  </tr>
                  <tr>
                    <Td>KR-20</Td>
                    <Td>0.70 or more (0.80 is good)</Td>
                    <Td>The reliability of the whole test</Td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="list-disc ml-6 space-y-1">
              <li>
                <strong>KEEP:</strong> difficulty 0.30–0.80, point-biserial 0.20 or more, and distractor efficiency 75%
                or more.
              </li>
              <li>
                <strong>REVISE:</strong> too easy or too hard, weak discrimination, or weak distractors.
              </li>
              <li>
                <strong>INVESTIGATE:</strong> a negative point-biserial or discrimination, often a wrong key.
              </li>
              <li>
                <strong>T1–T4</strong> are score groups, from the top, about a quarter of the students each; equal totals
                share a group, so the groups can differ in size.
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      {show(S.workflows) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="h-5 w-5" />
              {highlight("Typical use")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <ul className="list-disc ml-6 space-y-1">
              <li>
                <strong>Re-grade only:</strong> Step 1, then Step 2 (correct the key, Re-grade with New Answers),
                download, Finish.
              </li>
              <li>
                <strong>Item analysis only:</strong> Step 1, Skip, Step 3, Step 4.
              </li>
              <li>
                <strong>Both:</strong> Step 1, Step 2, Continue to Item Analysis, Step 3, Step 4.
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      {show(S.troubleshooting) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              {highlight("When something goes wrong")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <ul className="list-disc ml-6 space-y-1">
              <li>
                <strong>The file is not read:</strong> check its columns (Step 1 above).
              </li>
              <li>
                <strong>The version codes do not match:</strong> use the matching screen of Step 3, and check it.
              </li>
              <li>
                <strong>Answers are missing:</strong> check the answer-key rows (ID 0 or 000000000, with the
                version&apos;s code).
              </li>
              <li>
                <strong>Large files</strong> (thousands of students) take a few seconds.
              </li>
              <li>
                <strong>&quot;Your grading work is not being saved&quot;:</strong> the browser&apos;s storage for this site
                is blocked or full (very large files can fill it). The work stays while the window is open; download what
                you need before you close it.
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      {show(S.credit) && (
        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-5 w-5" />
              {highlight("Acknowledgement")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p>
              {highlight(
                "The first version of the grading tool was written in R by Dr. Nasir Abbas (Department of Mathematics, KFUPM)."
              )}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
