import { createContext, useContext, useEffect, useState } from "react";

/** The app's two sections: making exams (`/app`) and "Grade & Analyze" (`/grade`). */
export type Section = "exam" | "grade";

export interface SectionInfo {
  section: Section;
  /** False while the section is kept mounted but hidden behind the other one. */
  active: boolean;
}

/**
 * Set by the workspace (`components/layout/Workspace.tsx`) around each section. Both
 * sections stay mounted once visited, so their unsaved work survives a switch; the
 * hidden one must not react to keys, menus or dialogs. Outside a workspace (tests,
 * other pages) there is no section and everything counts as active.
 */
export const SectionContext = createContext<SectionInfo | null>(null);

export function useSectionInfo(): SectionInfo | null {
  return useContext(SectionContext);
}

export function useSectionActive(): boolean {
  return useContext(SectionContext)?.active ?? true;
}

interface OverlayOpenProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Open state for a dialog, sheet or select root that closes while its section is
 * hidden. A modal left open in a hidden section would still cover the page (it is
 * rendered at the end of <body>) and block the visible section. A controlled overlay
 * keeps its own state, so it shows again when its section returns; an uncontrolled
 * one is closed. Always passes a controlled `open` to Radix, which must not switch
 * between controlled and uncontrolled.
 */
export function useSectionOverlay({ open, defaultOpen, onOpenChange }: OverlayOpenProps) {
  const active = useSectionActive();
  const controlled = open !== undefined;
  const [ownOpen, setOwnOpen] = useState(defaultOpen ?? false);

  useEffect(() => {
    if (!active && !controlled) setOwnOpen(false);
  }, [active, controlled]);

  return {
    open: active && (controlled ? open : ownOpen),
    onOpenChange: (next: boolean) => {
      if (!controlled) setOwnOpen(next);
      onOpenChange?.(next);
    },
  };
}
