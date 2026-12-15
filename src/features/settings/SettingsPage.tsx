import { useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { useUI, type Theme } from "@/stores/ui";
import { useData } from "@/stores/data";
import { useFocus } from "@/stores/focus";
import { download, toCsv } from "@/lib/export";
import { weekdays } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";
import { signOut } from "@/data/sync";
import { useInstall } from "@/lib/useInstall";

const themes: { id: Theme; label: string; icon: typeof Sun }[] = [{ id: "light", label: "Light", icon: Sun }, { id: "dark", label: "Dark", icon: Moon }, { id: "system", label: "System", icon: Monitor }];

const exports = [
  { label: "Everything (JSON)", run: () => {
    const { tasks, habits, checkins } = useData.getState();
    download("dayflow-export.json", JSON.stringify({ app: "dayflow", exportedAt: new Date().toISOString(), tasks, habits, checkins, focusSessions: useFocus.getState().sessions }, null, 2), "application/json");
  } },
  { label: "Tasks (CSV)", run: () => {
    const rows = useData.getState().tasks.map((t) => [t.title, t.description, t.priority, t.category, t.dueDate, t.dueTime, t.completedAt]);
    download("dayflow-tasks.csv", toCsv([["title", "description", "priority", "category", "deadline", "deadline_time", "completed_at"], ...rows]), "text/csv");
  } },
  { label: "Habits (CSV)", run: () => {
    const { habits, checkins } = useData.getState();
    const rows = habits.map((h) => [h.name, h.description, h.icon, h.color, h.targetDays.map((n) => weekdays[n - 1]).join(" "), h.startDate, (checkins[h.id] ?? []).length]);
    download("dayflow-habits.csv", toCsv([["name", "description", "icon", "color", "days", "start_date", "total_checkins"], ...rows]), "text/csv");
  } },
  { label: "Check-ins (CSV)", run: () => {
    const { habits, checkins } = useData.getState();
    const rows = habits.flatMap((h) => [...(checkins[h.id] ?? [])].sort().map((d) => [h.name, d]));
    download("dayflow-checkins.csv", toCsv([["habit", "date"], ...rows]), "text/csv");
  } },
];

function InstallCard() {
  const { installed, canInstall, install } = useInstall();
  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Install app</h2>
      {installed ? (
        <p className="text-sm text-muted">dayflow. is installed on this device.</p>
      ) : canInstall ? (
        <>
          <p className="text-sm text-muted">Add dayflow. to your home screen or desktop. It opens like a normal app.</p>
          <Button onClick={() => void install()}>Install dayflow.</Button>
        </>
      ) : (
        <p className="text-sm text-muted">In Chrome, open the menu and choose Install app (or Add to Home screen). On iPhone, tap Share, then Add to Home Screen. The install button shows up here when your browser supports it and the app is opened over https.</p>
      )}
    </Card>
  );
}

function NotificationsCard() {
  const supported = typeof Notification !== "undefined";
  const [perm, setPerm] = useState<NotificationPermission>(supported ? Notification.permission : "denied");
  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Notifications</h2>
      <p className="text-sm text-muted">Task reminders and timer alerts can notify you even when dayflow. is in another tab. They work while the app is open or running in the background; a fully closed app cannot be woken up.</p>
      {!supported ? <p className="text-sm text-muted">This browser does not support notifications.</p>
        : perm === "granted" ? <p className="text-sm text-ok">Notifications are on.</p>
        : perm === "denied" ? <p className="text-sm text-muted">Notifications are blocked. Allow them in the browser's site settings.</p>
        : <Button onClick={() => void Notification.requestPermission().then(setPerm)}>Enable notifications</Button>}
    </Card>
  );
}

function AccountCard() {
  const user = useAuth((s) => s.user);
  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Account</h2>
      {!supabase ? (
        <p className="text-sm text-muted">Local mode: your data stays in this browser. Add your Supabase keys to .env.local to turn on accounts and sync (see README).</p>
      ) : (
        <>
          <p className="text-sm text-muted">{user?.email ? `Signed in as ${user.email}.` : "Signed in (offline)."} Your data is saved to your account.</p>
          <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
        </>
      )}
    </Card>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useUI();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>

      <AccountCard />
      <InstallCard />
      <NotificationsCard />

      <Card className="space-y-3">
        <h2 className="font-semibold">Theme</h2>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Theme">
          {themes.map(({ id, label, icon: Icon }) => (
            <Button key={id} role="radio" aria-checked={theme === id} variant={theme === id ? "primary" : "outline"} onClick={() => setTheme(id)}>
              <Icon className="size-4" />{label}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Export your data</h2>
        <p className="text-sm text-muted">Download a copy of everything you have created.</p>
        <div className="flex flex-wrap gap-2">
          {exports.map((e) => <Button key={e.label} variant="outline" onClick={e.run}>{e.label}</Button>)}
        </div>
      </Card>
    </div>
  );
}
