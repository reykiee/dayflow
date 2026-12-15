import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { Toaster } from "sonner";
import { AppShell } from "@/app/AppShell";
import Dashboard from "@/features/dashboard/Dashboard";
import TasksPage from "@/features/tasks/TasksPage";
import HabitsPage from "@/features/habits/HabitsPage";
import { Card } from "@/components/ui";
import FocusPage from "@/features/focus/FocusPage";
import SettingsPage from "@/features/settings/SettingsPage";
import { AuthGate } from "@/features/auth/AuthGate";
import { PwaPrompt } from "@/components/PwaPrompt";
import { useUI } from "@/stores/ui";

const StatsPage = lazy(() => import("@/features/stats/StatsPage")); // loads the chart library only when opened

function Soon({ title }: { title: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      <Card>
        <p className="text-muted">Nothing here.</p>
      </Card>
    </div>
  );
}

export default function App() {
  const theme = useUI((s) => s.theme);
  return (
    <BrowserRouter>
      <AuthGate>
        <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="habits" element={<HabitsPage />} />
          <Route path="stats" element={<Suspense fallback={<p className="text-muted">Loading…</p>}><StatsPage /></Suspense>} />
          <Route path="focus" element={<FocusPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Soon title="Page not found" />} />
        </Route>
      </Routes>
      </AuthGate>
      <Toaster position="top-center" theme={theme} />
      <PwaPrompt />
    </BrowserRouter>
  );
}
