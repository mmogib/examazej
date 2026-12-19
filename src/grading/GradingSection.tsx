import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DocumentationPage } from "@/pages/Documentation";
import { useSectionActive } from "@/hooks/use-section";
import { WizardProvider } from "@/grading/wizard-context";
import { ExamWizard } from "@/grading/exam-wizard";

/**
 * The "Grade & Analyze" section (`/grade`): the grading wizard, loaded on the first
 * visit. Its progress (the students' file, an applied key, an accepted mapping file,
 * the step) is saved in the browser (wizard-state.ts) and comes back after a reload or
 * a desktop restart. Unapplied edits, the points and computed results live in the
 * steps' own state: they survive a section switch, not a reload.
 */
export default function GradingSection() {
  const active = useSectionActive();
  // Documentation is shown over the wizard, which stays mounted (hidden) meanwhile
  const [docsOpen, setDocsOpen] = useState(false);

  const openDocs = useCallback(() => {
    setDocsOpen(true);
    window.scrollTo?.(0, 0);
  }, []);

  // Desktop native menu "Help → Documentation", only while this section is shown
  useEffect(() => {
    if (!__DESKTOP__ || !active) return;
    return window.examazej?.onShowDocs(openDocs);
  }, [active, openDocs]);

  return (
    <div className="min-h-screen bg-gradient-academic flex flex-col">
      <Header onShowDocs={openDocs} currentStep={docsOpen ? "docs" : undefined} />
      <main className="flex-1">
        <div hidden={docsOpen} data-testid="grading">
          <WizardProvider>
            <div className="container mx-auto px-4 py-8 max-w-7xl">
              <ExamWizard />
            </div>
          </WizardProvider>
        </div>
        {docsOpen && <DocumentationPage onBack={() => setDocsOpen(false)} initialTab="grading" />}
      </main>
      <Footer />
    </div>
  );
}
