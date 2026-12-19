import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route, Navigate, matchPath, useLocation } from "react-router-dom";
import { PageTransition } from "@/components/PageTransition";
import { Workspace } from "@/components/layout/Workspace";
import { useDesktopUpdates } from "@/hooks/useDesktopUpdates";
import type { Section } from "@/hooks/use-section";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";
import Download from "./pages/Download";

const queryClient = new QueryClient();

// Desktop (Electron) loads from file:// → HashRouter; web uses BrowserRouter.
const Router = __DESKTOP__ ? HashRouter : BrowserRouter;

/** The section at this path: making exams (`/app`) or "Grade & Analyze" (`/grade`). */
function sectionAt(pathname: string): Section | null {
  if (matchPath("/app", pathname)) return "exam";
  if (matchPath("/grade", pathname)) return "grade";
  return null;
}

function AppRoutes() {
  const { pathname } = useLocation();
  // The two sections share one workspace outside <Routes>, so switching between
  // them does not unmount either one (Workspace.tsx)
  const section = sectionAt(pathname);
  if (section) return <Workspace section={section} />;

  return (
    <Routes>
      {/* Desktop boots straight into the app; web shows the Landing page. */}
      <Route
        path="/"
        element={
          __DESKTOP__ ? (
            <Navigate to="/app" replace />
          ) : (
            <PageTransition><Landing /></PageTransition>
          )
        }
      />
      <Route
        path="/download"
        element={
          __DESKTOP__ ? (
            <Navigate to="/app" replace />
          ) : (
            <PageTransition><Download /></PageTransition>
          )
        }
      />
      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
      <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
    </Routes>
  );
}

const App = () => {
  useDesktopUpdates(); // no-op on web

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Router>
        <AppRoutes />
      </Router>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
