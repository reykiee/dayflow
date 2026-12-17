import { dayKey } from "@/lib/dates";
import { dueKey } from "@/lib/remaining";
import type { Task } from "@/stores/data";

/** Today = due today or overdue. A finished task only counts on the day it was completed. */
export function todayTasks(tasks: Task[], now: Date) {
  const today = dayKey(now);
  const list = tasks.filter((t) => !!t.dueDate && t.dueDate <= today && (!t.completedAt || dayKey(new Date(t.completedAt)) === today));
  const active = list.filter((t) => !t.completedAt).sort((a, b) => dueKey(a).localeCompare(dueKey(b)));
  const done = list.length - active.length;
  return { list, active, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}
