/**
 * A failure in "Grade & Analyze" stays in that section (Codex 006, P1): with the
 * browser's storage blocked it still opens and warns that nothing is saved, and if the
 * section itself fails, "Make exams" keeps its exam draft.
 */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { getDefaultSettings } from "@/lib/core/settings";
import type { ExamJSON, ExamSettings, ImportInfo, Question } from "@/lib/types";

vi.mock("@/pages/Start", () => ({
  StartPage: ({ onDataLoaded }: { onDataLoaded: (data: ExamJSON, info?: ImportInfo) => void }) => (
    <button onClick={() => onDataLoaded(structuredClone(EXAM), { warnings: [] })}>Load test exam</button>
  ),
}));
vi.mock("@/pages/Documentation", () => ({ DocumentationPage: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));

/** When true, the grading section throws while rendering. */
let gradingFails = false;
vi.mock("@/grading/GradingSection", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/grading/GradingSection")>();
  return {
    default: () => {
      if (gradingFails) throw new Error("the grading section failed");
      return createElement(real.default);
    },
  };
});

/** How many times loading the grading section's code fails before it works (a dropped network). */
let failedLoads = 0;
vi.mock("@/grading/grading-chunk", () => ({
  importGradingSection: () =>
    failedLoads-- > 0
      ? Promise.reject(new TypeError("Failed to fetch dynamically imported module"))
      : import("@/grading/GradingSection"),
}));

import App from "../App";
import { reloadGradingSection } from "@/grading/load-grading-section";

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
    groups: "2",
    numberofvestions: 2,
    seed: "",
  } as ExamSettings,
  exam: { name: "master", ordering: null, preamble: "", kept_in_one_page: [], questions: [q("Q1"), q("Q2")] },
  options_order: {},
};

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
afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
  window.history.replaceState({}, "", "/");
  gradingFails = false;
  failedLoads = 0;
  vi.restoreAllMocks();
  localStorage.clear();
});

const $ = (selector: string) => document.querySelector<HTMLElement>(selector);
const section = (name: "exam" | "grade") => $(`[data-section="${name}"]`);
const button = (name: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === name);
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
async function until(check: () => boolean, what: string) {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await act(async () => new Promise((r) => setTimeout(r, 20)));
  }
  throw new Error(`timed out waiting for: ${what}`);
}
const examName = () => (document.getElementById("examname") as HTMLInputElement | null)?.value;

/** Start at /app with an exam draft (an edited exam name). */
function startWithExamDraft() {
  window.history.replaceState({}, "", "/app");
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(<App />));
  click(button("Load test exam"));
  type(document.getElementById("examname") as HTMLInputElement, "Midterm draft");
}

describe("a failure in Grade & Analyze stays there", () => {
  it("with the browser's storage blocked, it opens, warns that nothing is saved, and the exam draft is kept", async () => {
    vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    });
    startWithExamDraft();
    click($('[data-section="exam"] [data-section-switch="grade"]'));
    await until(() => !!$('[data-testid="save-failed"]'), "the not-saved warning");
    expect($('[data-testid="grading"]')).not.toBeNull();

    click($('[data-section="grade"] [data-section-switch="exam"]'));
    await until(() => section("exam")?.hidden === false, "Make exams shown");
    expect(examName()).toBe("Midterm draft");
  });

  it("if the section fails, it says so, and Make exams keeps its draft", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // React reports the caught error
    gradingFails = true;
    startWithExamDraft();
    click($('[data-section="exam"] [data-section-switch="grade"]'));
    await until(() => !!section("grade")?.querySelector('[role="alert"]'), "the section's error message");
    expect(section("grade")?.textContent).toContain("Grade & Analyze could not be shown");

    const back = Array.from(section("grade")!.querySelectorAll("a")).find((a) => a.textContent?.includes("Back to Make exams"));
    click(back);
    await until(() => section("exam")?.hidden === false, "Make exams shown");
    expect(examName()).toBe("Midterm draft");
  });

  it("if its code fails to load, Try again loads it again, and Make exams keeps its draft (Codex 007, N1)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failedLoads = 1;
    reloadGradingSection(); // a section not loaded yet in this test file, as on a first visit
    startWithExamDraft();
    click($('[data-section="exam"] [data-section-switch="grade"]'));
    await until(() => !!section("grade")?.querySelector('[role="alert"]'), "the section's error message");
    // Honest advice: a reload would clear the exam draft unless it is downloaded first
    expect(section("grade")?.textContent).toContain("download what you need before you reload the page");

    click(Array.from(section("grade")!.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Try again"));
    await until(() => !!$('[data-testid="grading"]'), "Grade & Analyze loaded on the second try");

    click($('[data-section="grade"] [data-section-switch="exam"]'));
    await until(() => section("exam")?.hidden === false, "Make exams shown");
    expect(examName()).toBe("Midterm draft");
  });
});
