import type { ReactNode } from "react";
import { Link, useInRouterContext } from "react-router-dom";

interface SectionLinkProps {
  /** An in-app path, such as "/app" or "/grade". */
  to: string;
  className?: string;
  children: ReactNode;
}

/**
 * A link to another part of the app, such as from the exam pages to "Grade &
 * Analyze". In the app it is a router link (it also works with the desktop app's
 * hash routes). Pages rendered on their own, as in tests, get a plain link.
 */
export function SectionLink({ to, className, children }: SectionLinkProps) {
  const inRouter = useInRouterContext();
  if (!inRouter) {
    return (
      <a href={to} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}
