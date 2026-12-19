import { createContext, useContext } from "react";
import type { CorrectAnswersMap, ExamRow, ItemAnalysisRow } from "@/lib/grading/types";
import type { WizardState } from "@/lib/grading/wizard-state";

export interface WizardContextType {
  state: WizardState;
  /** The last save failed (storage blocked or full): the work is kept only while the page is open. */
  saveFailed: boolean;
  /** Accept a successfully imported student file (always clears the later steps). */
  updateStudentData: (
    data: ExamRow[],
    numQuestions: number,
    fileName: string
  ) => void;
  /** Apply a re-graded answer key; returns true if loaded item analysis was cleared. */
  applyRegrade: (revisedData: ExamRow[], correctMap: CorrectAnswersMap) => boolean;
  /**
   * Accept an item-analysis file and complete Step 3, but only if the student
   * data are still the revision it was validated against; otherwise nothing changes.
   */
  acceptItemAnalysis: (
    data: ItemAnalysisRow[],
    hasPermutation: boolean,
    fileName: string,
    validatedRevision: number
  ) => void;
  setCurrentStep: (step: number) => void;
  markStepComplete: (step: number) => void;
  dismissNotice: () => void;
  resetWizard: () => void;
  saveToLocalStorage: () => void;
}

export const WizardContext = createContext<WizardContextType | undefined>(undefined);

export function useWizard() {
  const context = useContext(WizardContext);
  if (!context) {
    throw new Error("useWizard must be used within WizardProvider");
  }
  return context;
}
