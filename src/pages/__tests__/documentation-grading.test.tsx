/** The "Grade & Analyze" tab of the Documentation page. */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { DocumentationPage } from "../Documentation";

let root: Root | undefined;

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
});

function render(initialTab?: string) {
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(<DocumentationPage onBack={() => {}} initialTab={initialTab} />));
}
const activeTab = () => document.querySelector('[role="tab"][data-state="active"]')?.textContent?.trim();
const search = (text: string) => {
  const input = document.querySelector<HTMLInputElement>('input[placeholder^="Search"]')!;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};

describe("Documentation: Grade & Analyze", () => {
  it("opens on Getting Started, or on Grade & Analyze from that section", () => {
    render();
    expect(activeTab()).toBe("Getting Started");
    act(() => root?.unmount());
    root = undefined;
    render("grading");
    expect(activeTab()).toBe("Grade & Analyze");
  });

  it("explains the four steps and credits the first version", () => {
    render("grading");
    const text = document.body.textContent ?? "";
    for (const title of ["Step 1: the students' answers", "Step 2: re-grade (optional)", "Step 3: the mapping file (optional)", "Step 4: results"]) {
      expect(text).toContain(title);
    }
    expect(text).toContain("The first version of the grading tool was written in R by Dr. Nasir Abbas");
  });

  it("the search finds its cards", () => {
    render("grading");
    search("KR-20");
    expect(document.body.textContent).toContain("Step 4: results");
    expect(document.body.textContent).not.toContain("Step 2: re-grade (optional)");
    const tab = Array.from(document.querySelectorAll('[role="tab"]')).find((t) => t.textContent?.startsWith("Grade & Analyze"));
    expect(tab?.textContent).toMatch(/Grade & Analyze\d+/); // the match count badge
  });
});
