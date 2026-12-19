/**
 * Grading's saved session when the browser's storage fails (Codex 006, P1): blocked
 * (every access throws) or full (saving throws). Nothing may throw, a reload must never
 * bring back older work as if current, and the wizard says when work is not saved.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { clearSavedState, initialState, loadSavedState, persistState } from "@/lib/grading/wizard-state";
import { WizardProvider } from "@/grading/wizard-context";
import { useWizard } from "@/grading/use-wizard";
import { ExamWizard } from "@/grading/exam-wizard";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const KEY = "kfupm_exam_wizard_v1";
const denied = () => {
  throw new DOMException("The operation is insecure.", "SecurityError");
};
const full = () => {
  throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
};

let root: Root | undefined;
let container: HTMLDivElement | undefined;
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
  container?.remove();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("grading's saved session when storage fails", () => {
  it("blocked storage: nothing throws, nothing is restored, and saving reports the failure", () => {
    vi.spyOn(globalThis, "localStorage", "get").mockImplementation(denied);
    expect(loadSavedState()).toEqual(initialState);
    expect(persistState({ ...initialState, currentStep: 2 })).toBe(false);
    expect(() => clearSavedState()).not.toThrow();
  });

  it("an unreadable session whose removal also fails still starts fresh", () => {
    localStorage.setItem(KEY, "{not json");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(denied);
    expect(loadSavedState()).toEqual(initialState);
  });

  it("full storage: the older session is removed, so a reload cannot bring it back", () => {
    expect(persistState({ ...initialState, studentDataFileName: "older.csv", currentStep: 3 })).toBe(true);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(full);
    expect(persistState({ ...initialState, studentDataFileName: "newer.csv" })).toBe(false);
    vi.restoreAllMocks();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(loadSavedState()).toEqual(initialState);
  });

  it("when removing the older session frees the space, the save succeeds", () => {
    persistState({ ...initialState, studentDataFileName: "older.csv" });
    const realSetItem = Storage.prototype.setItem;
    let calls = 0;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (calls++ === 0) full();
      realSetItem.call(this, key, value);
    });
    expect(persistState({ ...initialState, studentDataFileName: "newer.csv" })).toBe(true);
    vi.restoreAllMocks();
    expect(loadSavedState().studentDataFileName).toBe("newer.csv");
  });

  it("the wizard warns while its work is not saved, and stops once a save works", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(full);
    let wizard: ReturnType<typeof useWizard> | undefined;
    function Probe() {
      const value = useWizard();
      useEffect(() => {
        wizard = value;
      });
      return null;
    }
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => {
      root!.render(createElement(WizardProvider, null, createElement(Probe), createElement(ExamWizard)));
    });
    const warning = () => document.querySelector('[data-testid="save-failed"]');
    expect(warning()?.textContent).toContain("not being saved");

    vi.restoreAllMocks();
    await act(async () => wizard!.setCurrentStep(1));
    expect(warning()).toBeNull();
  });
});
