import { NavLink, Outlet, useLocation } from "react-router";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CalendarCheck, ChartColumn, House, ListChecks, Monitor, Moon, Settings, Sun, Timer, User } from "lucide-react";
import { Button } from "@/components/ui";
import { useUI, type Theme } from "@/stores/ui";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";
import { useOnline } from "@/lib/useOnline";
import { ReminderRunner, TimerRunner } from "@/components/Runners";

const tabs = [
  { to: "/", label: "Home", icon: House },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/habits", label: "Habits", icon: CalendarCheck },
  { to: "/focus", label: "Focus", icon: Timer },
  { to: "/stats", label: "Stats", icon: ChartColumn },
];
const themeIcon = { light: Sun, dark: Moon, system: Monitor };
const nextTheme: Record<Theme, Theme> = { light: "dark", dark: "system", system: "light" };

function ThemeToggle() {
  const { theme, setTheme } = useUI();
  const Icon = themeIcon[theme];
  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(nextTheme[theme])} aria-label={`Theme: ${theme}. Switch theme`}>
      <Icon className="size-5" />
    </Button>
  );
}

const Logo = () => (
  <span className="text-xl font-extrabold tracking-tight">
    dayflow<span className="text-accent">.</span>
  </span>
);

const sideLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
    isActive ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
  );

export function AppShell() {
  const { pathname } = useLocation();
  const online = useOnline();
  const remote = useAuth((s) => !!supabase && !!s.user);
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <TimerRunner />
      <ReminderRunner />
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line p-4 md:flex">
        <div className="px-3 pb-6 pt-2">
          <Logo />
        </div>
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} className={sideLink}>
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
        <div className="mt-auto flex items-center justify-between">
          <NavLink to="/settings" className={sideLink}>
            <Settings className="size-5" />
            Settings
          </NavLink>
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        {remote && !online && (
          <p role="status" className="bg-warn/15 px-4 py-2 text-center text-sm font-medium text-warn">
            You're offline. Showing your last saved data; changes need an internet connection.
          </p>
        )}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-2 backdrop-blur md:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <NavLink to="/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-full bg-surface-2">
              <User className="size-5" />
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 md:px-10 md:pb-12 md:pt-12">
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          {tabs.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => cn("flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium", isActive ? "text-accent" : "text-muted")}
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
