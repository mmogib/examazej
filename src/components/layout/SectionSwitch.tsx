import { BarChart3, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { Section } from "@/hooks/use-section";

const SECTIONS: { section: Section; to: string; label: string; Icon: typeof FileText }[] = [
  { section: "exam", to: "/app", label: "Make exams", Icon: FileText },
  { section: "grade", to: "/grade", label: "Grade & Analyze", Icon: BarChart3 },
];

/**
 * The header's switch between the two sections. Both stay open in the background,
 * so switching keeps an unsaved exam and grading work. Below the medium breakpoint
 * only the icons show (the names stay as accessible labels).
 */
export function SectionSwitch({ current }: { current: Section }) {
  return (
    <nav aria-label="Sections" className="flex items-center rounded-md border bg-muted/40 p-0.5">
      {SECTIONS.map(({ section, to, label, Icon }) => {
        const isCurrent = section === current;
        return (
          <Link
            key={section}
            to={to}
            aria-current={isCurrent ? "page" : undefined}
            aria-label={label}
            title={label}
            data-section-switch={section}
            className={cn(
              "flex items-center gap-2 rounded px-3 py-1.5 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCurrent
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden md:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
