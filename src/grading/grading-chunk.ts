/** Imports the "Grade & Analyze" section's code (its own chunk, with SheetJS). Its own module, so a test can make it fail. */
export const importGradingSection = () => import("@/grading/GradingSection");
