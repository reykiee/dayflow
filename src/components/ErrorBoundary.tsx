import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { download } from "@/lib/export";

/** If a page crashes, show what happened and a way out, instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const backup = () => download("dayflow-backup.json", localStorage.getItem("dayflow-data") ?? "{}", "application/json");
    const reset = () => {
      if (confirm("Delete all tasks and habits saved in this browser? Download a backup first.")) {
        localStorage.removeItem("dayflow-data");
        location.reload();
      }
    };
    return (
      <Card className="space-y-3 border-danger/40">
        <h1 className="text-xl font-bold">Something went wrong on this page</h1>
        <p className="break-words text-sm text-muted">{error.message}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => location.reload()}>Reload</Button>
          <Button variant="outline" onClick={backup}>Download backup</Button>
          <Button variant="outline" onClick={reset}>Delete saved data</Button>
        </div>
      </Card>
    );
  }
}
