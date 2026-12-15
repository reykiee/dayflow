import { eachDayOfInterval, endOfWeek, format, startOfWeek, subDays } from "date-fns";
import { dayKey } from "@/lib/dates";
import { habitStats } from "@/lib/habits";
import type { Habit, Task } from "@/stores/data";

/** Every number on the Statistics page is computed from the stored tasks, habits and check-ins. */
export function buildStats(tasks: Task[], habits: Habit[], checkins: Record<string, string[]>, now: Date) {
  const doneByDay: Record<string, number> = {};
  for (const t of tasks) if (t.completedAt) doneByDay[dayKey(new Date(t.completedAt))] = (doneByDay[dayKey(new Date(t.completedAt))] ?? 0) + 1;
  const checkByDay: Record<string, number> = {};
  for (const h of habits) for (const k of checkins[h.id] ?? []) checkByDay[k] = (checkByDay[k] ?? 0) + 1;

  const point = (d: Date, label: string) => ({ label, tasks: doneByDay[dayKey(d)] ?? 0, habits: checkByDay[dayKey(d)] ?? 0 });
  const mon = startOfWeek(now, { weekStartsOn: 1 });
  const sun = endOfWeek(now, { weekStartsOn: 1 });
  const week = eachDayOfInterval({ start: mon, end: sun }).map((d) => point(d, format(d, "EEE")));
  const lastWeek = eachDayOfInterval({ start: subDays(mon, 7), end: subDays(sun, 7) }).map((d) => point(d, ""));
  const month = eachDayOfInterval({ start: subDays(now, 29), end: now }).map((d) => point(d, format(d, "d MMM")));
  const sum = (a: { tasks: number; habits: number }[], f: "tasks" | "habits") => a.reduce((n, x) => n + x[f], 0);

  const per = habits.map((habit) => ({ habit, ...habitStats(habit, checkins[habit.id] ?? [], now) }));
  const done = tasks.filter((t) => t.completedAt).length;
  return {
    completed: done,
    active: tasks.length - done,
    taskRate: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    activeHabits: habits.length,
    habitRate: per.length ? Math.round(per.reduce((n, p) => n + p.rate, 0) / per.length) : 0,
    week, month, per,
    best: per.length ? [...per].sort((a, b) => b.month - a.month || b.longest - a.longest)[0] : null,
    thisWeek: { tasks: sum(week, "tasks"), habits: sum(week, "habits") },
    lastWeek: { tasks: sum(lastWeek, "tasks"), habits: sum(lastWeek, "habits") },
  };
}
