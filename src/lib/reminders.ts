import type { Task } from "@/stores/data";

const DAY = 24 * 60 * 60 * 1000;

/** Reminders whose time has come (within the last 24 hours) and that were not shown yet. */
export function dueReminders(tasks: Task[], now: Date, seen: Set<string>) {
  return tasks.filter((t) => {
    if (t.completedAt || !t.reminderAt) return false;
    const at = new Date(t.reminderAt).getTime();
    return at <= now.getTime() && now.getTime() - at < DAY && !seen.has(`${t.id}${t.reminderAt}`);
  });
}
