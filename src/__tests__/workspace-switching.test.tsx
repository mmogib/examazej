/**
 * The two sections, "Make exams" (/app) and "Grade & Analyze" (/grade), share one
 * workspace that keeps both mounted (Codex 005, P2). Switching, also with Back and
 * Forward, must keep an exam draft and grading drafts, and the hidden section must
 * not react to keys or keep its dialogs open.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { getDefaultSettings } from "@/lib/core/settings";
import type { ExamJSON, ExamSettings, ImportInfo, Question } from "@/lib/types";

// The exam pages that are not under test: Start loads a fixed exam
vi.mock("@/pages/Start", () => ({
  StartPage: ({ onDataLoaded }: { onDataLoaded: (data: ExamJSON, info?: ImportInfo) => void }) => (
    <button onClick={() => onDataLoaded(structuredClone(EXAM), { warnings: [] })}>Load test exam</button>
  ),
}));
vi.mock("@/pages/Results", () => ({ ResultsPage: () => <div data-testid="results" /> }));
vi.mock("@/pages/Documentation", () => ({
  DocumentationPage: ({ onBack }: { onBack: () => void }) => <button onClick={onBack}>Back from docs</button>,
}));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));

import App from "../App";

const q = (text: string): Question => ({
  text,
  group: 1,
  order: 1,
  choices: [[{ text: "a" }, { text: "b" }, { text: "c" }], 0, null],
  keepOnSeparatePage: false,
});
const EXAM: ExamJSON = {
  setting: {
    ...getDefaultSettings(),
    university: "U",
    department: "D",
    coursecode: "C 101",
    examname: "Final",
    groups: "3",
    numberofvestions: 2,
    seed: "",
  } as ExamSettings,
  exam: { name: "master", ordering: null, preamble: "", kept_in_one_page: [], questions: [q("Q1"), q("Q2"), q("Q3")] },
  options_order: {},
};

/** A saved grading session (as wizard-state.ts writes it): two questions, at `step`. */
function saveGradingSession(step: 2 | 3) {
  const row = (ID: string, a: string, b: string) => ({ ID, Code: "1", "1": a, "2": b });
  localStorage.setItem(
    "kfupm_exam_wizard_v1",
    JSON.stringify({
      version: 2,
      state: {
        studentData: [row("0", "A", "B"), row("s1", "A", "B"), row("s2", "A", "C")],
        studentDataFileName: "students.csv",
        numQuestions: 2,
        studentRevision: 1,
        correctAnswersMap: null,
        hasRegraded: false,
        itemAnalysisData: null,
        itemAnalysisFileName: null,
        hasPermutation: false,
        currentStep: step,
        completedSteps: step === 3 ? [1, 2] : [1],
        notice: null,
      },
    }),
  );
}

let root: Root | undefined;

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  vi.stubGlobal("scrollTo", vi.fn());
});
afterAll(() => vi.unstubAllGlobals());

beforeEach(() => localStorage.clear());
afterEach(() => {
  if (root) {
    act(() => root?.unmount());
    root = undefined;
  }
  document.body.replaceChildren();
  window.history.replaceState({}, "", "/");
});

const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const section = (name: "exam" | "grade") => $(`[data-section="${name}"]`);
const button = (name: string, within: ParentNode = document) =>
  Array.from(within.querySelectorAll("button")).find((b) => b.textContent?.trim() === name);
const click = (element: Element | null | undefined) => {
  if (!element) throw new Error("element not found");
  act(() => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
};
const type = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
/** Wait (letting React and the lazy grading chunk settle) until `check` holds. */
async function until(check: () => boolean, what: string) {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await act(async () => new Promise((r) => setTimeout(r, 20)));
  }
  throw new Error(`timed out waiting for: ${what}`);
}
/** The header switch of the section shown, to the other section. */
const switchTo = async (target: "exam" | "grade") => {
  const from = target === "exam" ? "grade" : "exam";
  const link = `[data-section="${from}"] [data-section-switch="${target}"]`;
  await until(() => !!$(link), `the switch in ${from}`);
  click($(link));
  await until(() => section(target)?.hidden === false, `${target} shown`);
};
const browserBack = async (expected: string) => {
  act(() => window.history.back());
  await until(() => window.location.pathname === expected && !!section(expected === "/app" ? "exam" : "grade") && section(expected === "/app" ? "exam" : "grade")?.hidden === false, `back to ${expected}`);
};
const browserForward = async (expected: string) => {
  act(() => window.history.forward());
  await until(() => window.location.pathname === expected && section(expected === "/app" ? "exam" : "grade")?.hidden === false, `forward to ${expected}`);
};
const checked = (id: string) => document.getElementById(id)?.getAttribute("aria-checked") === "true";
const examName = () => (document.getElementById("examname") as HTMLInputElement | null)?.value;
const currentChip = () => $('[aria-current="true"][data-testid^="chip-"]')?.getAttribute("data-testid");

function renderAt(path: string) {
  window.history.replaceState({}, "", path);
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(<App />));
}

describe("switching between Make exams and Grade & Analyze", () => {
  it("keeps an exam draft and an unapplied answer-key edit, also with Back and Forward", async () => {
    saveGradingSession(2);
    renderAt("/app");
    expect(section("grade")).toBeNull(); // loaded on the first visit only
    click(button("Load test exam"));
    type(document.getElementById("examname") as HTMLInputElement, "Midterm draft");

    await switchTo("grade");
    await until(() => !!document.getElementById("1-0-C"), "Step 2's key editor");
    expect(section("exam")?.hidden).toBe(true);
    expect(examName()).toBe("Midterm draft"); // still mounted, only hidden
    click(document.getElementById("1-0-C"));
    expect(checked("1-0-C")).toBe(true);

    await switchTo("exam");
    expect(examName()).toBe("Midterm draft");
    expect(section("grade")?.hidden).toBe(true);
    expect(checked("1-0-C")).toBe(true);

    await browserBack("/grade");
    expect(checked("1-0-C")).toBe(true);
    expect(button("Re-grade with New Answers")).toBeDefined();
    await browserForward("/app");
    expect(examName()).toBe("Midterm draft");
  });

  it("keeps a Step 3 column-mapping draft", async () => {
    saveGradingSession(3);
    renderAt("/grade");
    await until(() => !!section("grade")?.querySelector('input[type="file"]'), "Step 3's upload");
    const input = section("grade")!.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(["Foo,Bar,Baz\n1,2,3\n"], "unknown.csv");
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const mappingShown = () => !!section("grade")?.textContent?.includes("Map Your CSV Columns");
    await until(mappingShown, "the column-mapping screen");

    await switchTo("exam");
    await switchTo("grade");
    expect(mappingShown()).toBe(true);
  });

  it("the hidden exam section ignores the Questions page's arrow keys", async () => {
    renderAt("/app");
    click(button("Load test exam"));
    click(button("Next: Review questions"));
    expect(currentChip()).toBe("chip-1");
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(currentChip()).toBe("chip-2");

    await switchTo("grade");
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    await switchTo("exam");
    expect(currentChip()).toBe("chip-2");
  });

  it("a dialog of the hidden section closes, and is back when its section returns", async () => {
    saveGradingSession(2);
    renderAt("/app");
    await switchTo("grade");
    await until(() => !!button("Start Over", section("grade")!), "the wizard's Start Over");
    click(button("Start Over", section("grade")!));
    const dialogOpen = () => !!$('[role="alertdialog"]');
    expect(dialogOpen()).toBe(true);

    // The browser's Back button can be used while a dialog is open
    await browserBack("/app");
    expect(dialogOpen()).toBe(false);
    expect(document.body.style.pointerEvents).not.toBe("none");
    click(button("Load test exam")); // the exam section can be used

    await browserForward("/grade");
    expect(dialogOpen()).toBe(true);
  });
});
