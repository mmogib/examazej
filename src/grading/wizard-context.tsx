import { useState, useEffect, ReactNode } from "react";
import { ExamRow, ItemAnalysisRow, CorrectAnswersMap } from "@/lib/grading/types";
import {
  acceptItemAnalysisTransition,
  applyNewStudentData,
  applyRegradedKey,
  clearSavedState,
  initialState,
  loadSavedState,
  persistState,
  type WizardState,
} from "@/lib/grading/wizard-state";
import { WizardContext } from "@/grading/use-wizard";

export function WizardProvider({ children }: { children: ReactNode }) {
  // The saved session is restored before the first render
  const [state, setState] = useState<WizardState>(loadSavedState);
  // The last save failed (storage blocked or full): the wizard shows a warning
  const [saveFailed, setSaveFailed] = useState(false);

  const saveToLocalStorage = () => setSaveFailed(!persistState(state));

  // Auto-save to localStorage whenever state changes
  useEffect(() => {
    setSaveFailed(!persistState(state));
  }, [state]);

  const updateStudentData = (
    data: ExamRow[],
    numQuestions: number,
    fileName: string
  ) => {
    // Computed from the latest state, so queued updates cannot be lost
    setState((prev) => applyNewStudentData(prev, data, numQuestions, fileName));
  };

  const applyRegrade = (revisedData: ExamRow[], correctMap: CorrectAnswersMap) => {
    // The return value (for Step 2's message) is computed from this render's
    // state; the update itself is applied to the latest state
    const cleared = applyRegradedKey(state, revisedData, correctMap).itemAnalysisCleared;
    setState((prev) => applyRegradedKey(prev, revisedData, correctMap).state);
    return cleared;
  };

  const acceptItemAnalysis = (
    data: ItemAnalysisRow[],
    hasPermutation: boolean,
    fileName: string,
    validatedRevision: number
  ) => {
    setState((prev) => acceptItemAnalysisTransition(prev, data, hasPermutation, fileName, validatedRevision));
  };

  const setCurrentStep = (step: number) => {
    // Moving on dismisses a Step 1 notice, so it never outlives the import it describes
    setState((prev) => ({
      ...prev,
      currentStep: step,
      notice: null,
    }));
  };

  const markStepComplete = (step: number) => {
    setState((prev) => ({
      ...prev,
      completedSteps: prev.completedSteps.includes(step)
        ? prev.completedSteps
        : [...prev.completedSteps, step],
    }));
  };

  const dismissNotice = () => {
    setState((prev) => (prev.notice ? { ...prev, notice: null } : prev));
  };

  const resetWizard = () => {
    // The revision keeps counting up, so work started before Start Over can
    // never match the data loaded after it
    setState((prev) => ({ ...initialState, studentRevision: prev.studentRevision + 1 }));
    clearSavedState();
  };

  return (
    <WizardContext.Provider
      value={{
        state,
        saveFailed,
        updateStudentData,
        applyRegrade,
        acceptItemAnalysis,
        setCurrentStep,
        markStepComplete,
        dismissNotice,
        resetWizard,
        saveToLocalStorage,
      }}
    >
      {children}
    </WizardContext.Provider>
  );
}
