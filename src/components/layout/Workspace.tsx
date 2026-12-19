import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import Index from "@/pages/Index";
import { SectionContext, type Section } from "@/hooks/use-section";
import { SectionErrorBoundary } from "@/components/layout/SectionErrorBoundary";
import { currentGradingSection, reloadGradingSection } from "@/grading/load-grading-section";

const ORDER: Section[] = ["exam", "grade"];

function SectionLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center gap-2 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
      Loading Grade &amp; Analyze…
    </div>
  );
}

/**
 * `/app` and `/grade`. Each section is mounted on its first visit and then kept,
 * hidden while the other one is shown, so an unsaved exam or grading draft survives
 * a switch (also with Back and Forward). The hidden section gets `active: false`
 * (SectionContext): its keys, menu commands and dialogs stay quiet.
 */
export function Workspace({ section }: { section: Section }) {
  const [visited, setVisited] = useState<Section[]>([section]);
  if (!visited.includes(section)) setVisited([...visited, section]);

  // Loaded on the first visit to "Grade & Analyze", with SheetJS and the rest of its code.
  // After a failed load, "Try again" switches to a new lazy component (Codex 007, N1).
  const [GradingSection, setGradingSection] = useState(currentGradingSection);
  const retryGrading = () => setGradingSection(() => reloadGradingSection());

  // Fade in when the workspace is entered (as the other pages do), not on a switch
  const [entered, setEntered] = useState(false);
  useEffect(() => setEntered(true), []);

  // Each section keeps its own scroll position
  const scrollTops = useRef<Partial<Record<Section, number>>>({});
  const shown = useRef(section);
  useEffect(() => {
    const onScroll = () => {
      scrollTops.current[shown.current] = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    if (shown.current === section) return;
    shown.current = section;
    window.scrollTo?.(0, scrollTops.current[section] ?? 0);
    // The switch that was clicked is now hidden: give focus to this section's switch,
    // or to the section itself while its code is still loading (first visit)
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused.closest("[data-section][hidden]")) {
      const target =
        document.querySelector<HTMLElement>(`[data-section="${section}"] [data-section-switch="${section}"]`) ??
        document.querySelector<HTMLElement>(`[data-section="${section}"]`);
      target?.focus({ preventScroll: true });
    }
  }, [section]);

  return (
    <div
      className={`page-transition ${entered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}
      style={{
        transitionProperty: "opacity, transform",
        transitionDuration: "300ms",
        transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {ORDER.filter((s) => visited.includes(s)).map((s) => (
        <div key={s} data-section={s} hidden={s !== section} tabIndex={-1} className="outline-none">
          <SectionContext.Provider value={{ section: s, active: s === section }}>
            {s === "exam" ? (
              <Index />
            ) : (
              <SectionErrorBoundary name="Grade & Analyze" otherPath="/app" otherName="Make exams" onRetry={retryGrading}>
                <Suspense fallback={<SectionLoading />}>
                  <GradingSection />
                </Suspense>
              </SectionErrorBoundary>
            )}
          </SectionContext.Provider>
        </div>
      ))}
    </div>
  );
}
