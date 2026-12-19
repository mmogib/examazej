import { ExamRow, ItemAnalysisRow, CorrectAnswersMap } from "@/lib/grading/types";
import { createLogger } from "@/lib/utils/logger";
import { isSolutionRow } from "@/lib/grading/excel-utils";

const logger = createLogger("GRADING_STATE");

const STORAGE_KEY = "kfupm_exam_wizard_v1";
/**
 * 2 (v1.9.1, P11): adds studentRevision. Version-1 sessions are migrated once,
 * keeping the student data but not the item analysis (see migrateStoredState).
 */
const STORAGE_VERSION = 2;

/** What a state change removed, for a one-time message in Step 1 (never persisted). */
export interface WizardNotice {
  kind: "student-data-replaced" | "session-upgraded";
  itemAnalysisRemoved: boolean;
  /** File name of the removed item-analysis file, when known. */
  itemAnalysisFileName: string | null;
  /** Step 2 re-grading metadata of the previous data was reset. */
  regradeReset: boolean;
}

export interface WizardState {
  // Step 1: Student Data
  studentData: ExamRow[] | null;
  studentDataFileName: string | null;
  numQuestions: number;
  /**
   * Goes up whenever the working student data change: a Step 1 import, a
   * re-grade that changes the key, or Start Over. An item-analysis file is
   * accepted only for the revision it was validated against (P11).
   */
  studentRevision: number;

  // Step 2: Re-grading
  correctAnswersMap: CorrectAnswersMap | null;
  hasRegraded: boolean;

  // Step 3: Item Analysis
  itemAnalysisData: ItemAnalysisRow[] | null;
  itemAnalysisFileName: string | null;
  hasPermutation: boolean;

  // Metadata
  currentStep: number;
  completedSteps: number[];

  /** Transient: shown once, not saved to localStorage. */
  notice: WizardNotice | null;
}

export const initialState: WizardState = {
  studentData: null,
  studentDataFileName: null,
  numQuestions: 0,
  studentRevision: 0,
  correctAnswersMap: null,
  hasRegraded: false,
  itemAnalysisData: null,
  itemAnalysisFileName: null,
  hasPermutation: false,
  currentStep: 1,
  completedSteps: [],
  notice: null,
};

/**
 * State transition for Step 2 "Re-grade": the revised data (solution rows
 * rewritten with the corrected key) becomes the working exam data, so Steps 3
 * and 4 and later page loads use the corrected key. If the key actually changed
 * and an item-analysis file was already accepted, that file was validated
 * against the old key, so it is cleared and must be uploaded again.
 */
export function applyRegradedKey(
  prev: WizardState,
  revisedData: ExamRow[],
  correctMap: CorrectAnswersMap
): { state: WizardState; itemAnalysisCleared: boolean } {
  const solutionRows = (data: ExamRow[] | null) =>
    JSON.stringify((data ?? []).filter((row) => isSolutionRow(row)));
  const keyChanged = solutionRows(prev.studentData) !== solutionRows(revisedData);
  const clearItemAnalysis = keyChanged && prev.itemAnalysisData !== null;

  return {
    itemAnalysisCleared: clearItemAnalysis,
    state: {
      ...prev,
      studentData: revisedData,
      // A changed key makes any item-analysis check still in progress obsolete
      studentRevision: keyChanged ? prev.studentRevision + 1 : prev.studentRevision,
      correctAnswersMap: correctMap,
      hasRegraded: true,
      ...(clearItemAnalysis && {
        itemAnalysisData: null,
        itemAnalysisFileName: null,
        hasPermutation: false,
        completedSteps: prev.completedSteps.filter((step) => step !== 3),
      }),
    },
  };
}

/**
 * State transition for a successful Step 1 import (P11). Every accepted import,
 * even of identical rows, starts a new dependency boundary: identical answers do
 * not prove it is the same exam. The new rows are taken as they are (any
 * corrected key inside them stays); everything built on the previous data is
 * cleared, and the wizard returns to Step 1.
 */
export function applyNewStudentData(
  prev: WizardState,
  data: ExamRow[],
  numQuestions: number,
  fileName: string
): WizardState {
  // A notice not yet seen (for example two imports in a row) keeps what it already reported
  const pending = prev.notice?.kind === "student-data-replaced" ? prev.notice : null;
  const itemAnalysisRemoved = prev.itemAnalysisData !== null || !!pending?.itemAnalysisRemoved;
  const removedName = prev.itemAnalysisData !== null ? prev.itemAnalysisFileName : pending?.itemAnalysisFileName ?? null;
  const regradeReset = prev.hasRegraded || prev.correctAnswersMap !== null || !!pending?.regradeReset;
  return {
    ...prev,
    studentData: data,
    studentDataFileName: fileName,
    numQuestions,
    studentRevision: prev.studentRevision + 1,
    correctAnswersMap: null,
    hasRegraded: false,
    itemAnalysisData: null,
    itemAnalysisFileName: null,
    hasPermutation: false,
    currentStep: 1,
    completedSteps: [1],
    notice:
      itemAnalysisRemoved || regradeReset
        ? {
            kind: "student-data-replaced",
            itemAnalysisRemoved,
            itemAnalysisFileName: itemAnalysisRemoved ? removedName : null,
            regradeReset,
          }
        : null,
  };
}

/**
 * State transition for accepting an item-analysis file in Step 3. A file
 * validated against an older revision of the student data (a late read, or a
 * mapping screen left open across a Step 1 import) is dropped, together with
 * its Step 3 completion.
 */
export function acceptItemAnalysisTransition(
  prev: WizardState,
  data: ItemAnalysisRow[],
  hasPermutation: boolean,
  fileName: string,
  validatedRevision: number
): WizardState {
  if (prev.studentData === null || prev.studentRevision !== validatedRevision) return prev;
  return {
    ...prev,
    itemAnalysisData: data,
    itemAnalysisFileName: fileName,
    hasPermutation,
    completedSteps: prev.completedSteps.includes(3) ? prev.completedSteps : [...prev.completedSteps, 3],
  };
}

/**
 * Restore a saved session. Version 2 is restored as saved (minus any notice).
 * Version 1 (before v1.9.1) is migrated once: its student data, file name and
 * question count are kept (including a key corrected in Step 2, which lives in
 * those rows), but its item-analysis file and re-grading state are not trusted,
 * because older versions could pair them with other student data (P11).
 * Anything else is discarded (null).
 */
export function migrateStoredState(parsed: unknown): WizardState | null {
  if (!parsed || typeof parsed !== "object") return null;
  const { version, state } = parsed as { version?: unknown; state?: Partial<WizardState> };
  if (!state || typeof state !== "object") return null;

  if (version === STORAGE_VERSION) {
    return { ...initialState, ...state, notice: null };
  }
  if (version === 1) {
    if (!state.studentData) return { ...initialState };
    const itemAnalysisRemoved = state.itemAnalysisData != null;
    const regradeReset = !!state.hasRegraded || state.correctAnswersMap != null;
    return {
      ...initialState,
      studentData: state.studentData,
      studentDataFileName: state.studentDataFileName ?? null,
      numQuestions: state.numQuestions ?? 0,
      studentRevision: 1,
      currentStep: 1,
      completedSteps: [1],
      notice:
        itemAnalysisRemoved || regradeReset
          ? {
              kind: "session-upgraded",
              itemAnalysisRemoved,
              itemAnalysisFileName: itemAnalysisRemoved ? state.itemAnalysisFileName ?? null : null,
              regradeReset,
            }
          : null,
    };
  }
  return null;
}

/**
 * localStorage that never throws (Codex 006, P1). A browser can block a site's storage
 * (every access then throws) or have it full (saving throws). Grading must then go on,
 * unsaved, and never take the app, with an exam being made, down with it.
 */
const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      logger.error("Cannot read the saved grading session:", error);
      return null;
    }
  },
  set(key: string, value: string): boolean {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      logger.error("Cannot save the grading session:", error);
      return false;
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      logger.error("Cannot remove the saved grading session:", error);
    }
  },
};

/**
 * The saved session, if any, as the wizard's starting state (used as a lazy
 * `useState` initialiser, so it is read once, before the first render). A
 * session that cannot be read or restored is removed. Never throws.
 */
export function loadSavedState(): WizardState {
  const stored = storage.get(STORAGE_KEY);
  if (!stored) return initialState;
  try {
    const restored = migrateStoredState(JSON.parse(stored));
    if (restored) return restored;
  } catch (error) {
    logger.error("Failed to load wizard state from localStorage:", error);
  }
  // Unknown version or unreadable: clear old data
  storage.remove(STORAGE_KEY);
  return initialState;
}

/**
 * Saves the session; false when it cannot be saved (storage blocked or full). Then the
 * session saved before is removed too, so that a reload never brings back older work
 * as if it were the current one (removing it may also free the space for this save).
 */
export function persistState(state: WizardState): boolean {
  const toSave = JSON.stringify({
    version: STORAGE_VERSION,
    state: { ...state, notice: null },
    timestamp: new Date().toISOString(),
  });
  if (storage.set(STORAGE_KEY, toSave)) return true;
  storage.remove(STORAGE_KEY);
  return storage.set(STORAGE_KEY, toSave);
}

export function clearSavedState() {
  storage.remove(STORAGE_KEY);
}
