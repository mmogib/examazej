import { lazy } from "react";
import { importGradingSection } from "@/grading/grading-chunk";

/**
 * The lazy "Grade & Analyze" section, shared by every mount of the workspace, so its code
 * loads once. React keeps a failed load for good (a lazy component never calls its loader
 * again), so after a failure `reloadGradingSection` makes a new one, which loads the code
 * again (Codex 007, N1).
 */
let current = lazy(importGradingSection);

export const currentGradingSection = () => current;

export function reloadGradingSection() {
  current = lazy(importGradingSection);
  return current;
}
