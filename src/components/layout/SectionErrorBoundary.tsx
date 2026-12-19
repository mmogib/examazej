import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { SectionLink } from "@/components/layout/SectionLink";
import { createLogger } from "@/lib/utils/logger";

const logger = createLogger("SECTION");

interface SectionErrorBoundaryProps {
  /** The section's name, for the message ("Grade & Analyze"). */
  name: string;
  /** Where the user can go meanwhile ("/app"), and its name. */
  otherPath: string;
  otherName: string;
  /** Called by "Try again" before the section is shown again (for example, to load its code again). */
  onRetry?: () => void;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  failed: boolean;
}

/**
 * Keeps an error in one section, or its code failing to load, inside that section
 * (Codex 006, P1). Without it React unmounts the whole app, and the other section's
 * unsaved work (an exam being made) is lost with it.
 */
export class SectionErrorBoundary extends Component<SectionErrorBoundaryProps, SectionErrorBoundaryState> {
  state: SectionErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error(`${this.props.name} failed:`, error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div role="alert" className="max-w-md space-y-4 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
          <h2 className="text-xl font-semibold">{this.props.name} could not be shown</h2>
          <p className="text-muted-foreground">
            Your work in {this.props.otherName} is still there. Try again. If that does not help, go back to{" "}
            {this.props.otherName} and download what you need before you reload the page: a reload clears work there
            that has not been downloaded.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              onClick={() => {
                this.props.onRetry?.();
                this.setState({ failed: false });
              }}
            >
              Try again
            </Button>
            <SectionLink to={this.props.otherPath} className={buttonVariants({ variant: "outline" })}>
              Back to {this.props.otherName}
            </SectionLink>
          </div>
        </div>
      </div>
    );
  }
}
