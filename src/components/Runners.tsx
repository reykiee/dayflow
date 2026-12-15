import { useEffect } from "react";
import { toast } from "sonner";
import { useData } from "@/stores/data";
import { useTimer } from "@/stores/timer";
import { clock } from "@/lib/dates";
import { dueReminders } from "@/lib/reminders";
import { notify } from "@/lib/notify";
import { useNow } from "@/lib/useNow";

/** Finishes the focus timer even when you are on another page, and shows the time in the tab title. */
export function TimerRunner() {
  const endsAt = useTimer((s) => s.endsAt);
  const now = useNow(1000);
  useEffect(() => {
    if (!endsAt) return;
    const t = setInterval(() => {
      if (Date.now() >= endsAt) useTimer.getState().complete();
    }, 500);
    return () => clearInterval(t);
  }, [endsAt]);
  useEffect(() => {
    document.title = endsAt ? `${clock(Math.max(0, endsAt - now.getTime()))} · dayflow.` : "dayflow.";
  }, [endsAt, now]);
  return null;
}

const KEY = "dayflow-reminded";
const shown = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/** Shows a task reminder when its time comes. Works while the app is open or running in the background. */
export function ReminderRunner() {
  const tasks = useData((s) => s.tasks);
  const now = useNow(30_000);
  useEffect(() => {
    const seen = new Set(shown());
    const due = dueReminders(tasks, now, seen);
    if (!due.length) return;
    for (const t of due) {
      seen.add(`${t.id}${t.reminderAt}`);
      toast(`Reminder: ${t.title}`, { duration: 15_000 });
      void notify("Reminder", t.title);
    }
    localStorage.setItem(KEY, JSON.stringify([...seen].slice(-200)));
  }, [tasks, now]);
  return null;
}
