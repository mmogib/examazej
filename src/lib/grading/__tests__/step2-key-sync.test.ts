/**
 * Step 2's editable answer key follows the working exam data (Codex 005, P3).
 * Its effect re-reads the key whenever the student data or the question count
 * change, also while Step 2 stays open, and a re-grade commits the edited key to
 * the working data and the saved session.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { WizardProvider } from "@/grading/wizard-context";
import { useWizard } from "@/grading/use-wizard";
import { Step2Regrading } from "@/grading/step2-regrading";
import { isSolutionRow } from "@/lib/grading/excel-utils";
import type { ExamRow } from "@/lib/grading/types";
import { examRow } from "./helpers";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const STORAGE_KEY = "kfupm_exam_wizard_v1";
// Row "0" of each exam is the solution row of version 1
const examA: ExamRow[] = [examRow("0", "1", ["A", "B"]), examRow("s1", "1", ["A", "B"]), examRow("s2", "1", ["A", "C"])];
const examB: ExamRow[] = [examRow("0", "1", ["C", "D"]), examRow("t1", "1", ["C", "D"]), examRow("t2", "1", ["E", "D"])];

let container: HTMLDivElement;
let root: Root;
let wizard: ReturnType<typeof useWizard>;

/** Reports the latest context value after every render (from an effect, not during render). */
function Probe({ onValue }: { onValue: (value: ReturnType<typeof useWizard>) => void }) {
  const value = useWizard();
  useEffect(() => {
    onValue(value);
  });
  return null;
}

/** Step 2 rendered on its own, so it stays mounted whatever the current step is. */
async function mountStep2() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  const probe = createElement(Probe, { onValue: (value) => (wizard = value) });
  await act(async () => {
    root.render(createElement(WizardProvider, null, probe, createElement(Step2Regrading)));
  });
}

/** The key editor's checkbox for version 1, question q (0-based), letter; null if not shown. */
const box = (q: number, letter: string) => document.getElementById(`1-${q}-${letter}`);
const checked = (q: number, letter: string) => box(q, letter)?.getAttribute("aria-checked") === "true";
const solution = (rows: ExamRow[] | null) => rows?.find((row) => isSolutionRow(row));

beforeEach(() => localStorage.clear());
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  container?.remove();
});

describe("Step 2's answer key", () => {
  it("is read again when the working data or question count change while Step 2 is open", async () => {
    await mountStep2();
    await act(async () => wizard.updateStudentData(examA, 2, "a.csv"));
    expect([checked(0, "A"), checked(1, "B")]).toEqual([true, true]);

    await act(async () => wizard.updateStudentData(examB, 2, "b.csv"));
    expect([checked(0, "A"), checked(0, "C"), checked(1, "B"), checked(1, "D")]).toEqual([false, true, false, true]);

    await act(async () => wizard.updateStudentData(examB, 1, "b.csv"));
    expect(checked(0, "C")).toBe(true);
    expect(box(1, "D")).toBeNull();
  });

  it("a re-grade commits the edited key to the working data and the saved session", async () => {
    await mountStep2();
    await act(async () => wizard.updateStudentData(examA, 2, "a.csv"));
    await act(async () => box(0, "A")!.click());
    await act(async () => box(0, "C")!.click());
    const regrade = [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("Re-grade with New Answers"));
    await act(async () => regrade!.click());

    expect(wizard.state.hasRegraded).toBe(true);
    expect(wizard.state.correctAnswersMap?.["1"]).toEqual([["C"], ["B"]]);
    expect(solution(wizard.state.studentData)?.["1"]).toBe("C");
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(solution(saved.state.studentData)?.["1"]).toBe("C");
    // The editor, re-read from the corrected working data, still shows the edit
    expect([checked(0, "A"), checked(0, "C")]).toEqual([false, true]);
  });

  it("after a restart, the file and the applied key come back; unapplied edits, points and results do not", async () => {
    // What the Documentation promises (Codex 006, P3)
    await mountStep2();
    await act(async () => wizard.updateStudentData(examA, 2, "a.csv"));
    await act(async () => box(0, "A")!.click());
    await act(async () => box(0, "C")!.click());
    const button = (text: string) => [...container.querySelectorAll("button")].find((b) => b.textContent?.includes(text));
    await act(async () => button("Re-grade with New Answers")!.click());
    expect(button("Download Student Results")).toBeDefined();

    // An edit not applied, and other points
    await act(async () => box(1, "D")!.click());
    const points = () => document.getElementById("points-per-q") as HTMLInputElement;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    await act(async () => {
      setValue?.call(points(), "3");
      points().dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect([checked(1, "D"), points().value]).toEqual([true, "3"]);

    // Restart: everything unmounted, then mounted again from the saved session
    await act(async () => root.unmount());
    container.remove();
    await mountStep2();
    expect(wizard.state.studentDataFileName).toBe("a.csv");
    expect(wizard.state.completedSteps).toContain(2);
    expect([checked(0, "A"), checked(0, "C")]).toEqual([false, true]);
    expect(checked(1, "D")).toBe(false);
    expect(points().value).toBe("5");
    expect(button("Download Student Results")).toBeUndefined();
  });
});
