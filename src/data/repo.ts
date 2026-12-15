import { supabase } from "@/lib/supabase";
import type { Habit, Task } from "@/stores/data";
import type { Session } from "@/stores/focus";
import type { Theme } from "@/stores/ui";

type Res<T> = { data: T; error: { message: string } | null };
const db = () => {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
};
const ok = <T>(r: Res<T>): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

interface TaskRow { id: string; title: string; description: string; priority: Task["priority"]; category: string; due_date: string | null; due_time: string | null; status: "active" | "completed"; completed_at: string | null; reminder_at: string | null }
interface HabitRow { id: string; name: string; description: string; icon: string; color: string; target_days: number[]; start_date: string }
interface SessionRow { id: string; task_id: string | null; mode: Session["mode"]; planned_seconds: number; started_at: string; ended_at: string; completed: boolean }

export const taskToRow = (t: Task) => ({
  id: t.id, title: t.title.trim() || "Untitled task", description: t.description, priority: t.priority,
  category: t.category.trim() || "General", due_date: t.dueDate, due_time: t.dueTime,
  status: t.completedAt ? ("completed" as const) : ("active" as const), completed_at: t.completedAt, reminder_at: t.reminderAt,
});
export const taskFromRow = (r: TaskRow): Task => ({
  id: r.id, title: r.title, description: r.description, priority: r.priority, category: r.category, dueDate: r.due_date, dueTime: r.due_time ? r.due_time.slice(0, 5) : null, completedAt: r.completed_at, reminderAt: r.reminder_at,
});
export const habitToRow = (h: Habit) => ({
  id: h.id, name: h.name.trim() || "Habit", description: h.description, icon: h.icon || "✨", color: h.color,
  frequency: h.targetDays.length === 7 ? ("daily" as const) : ("custom" as const), target_days: h.targetDays, start_date: h.startDate,
});
export const habitFromRow = (r: HabitRow): Habit => ({
  id: r.id, name: r.name, description: r.description, icon: r.icon, color: r.color, targetDays: r.target_days, startDate: r.start_date,
});
const sessionFromRow = (r: SessionRow): Session => ({
  id: r.id, taskId: r.task_id, mode: r.mode, plannedSeconds: r.planned_seconds, startedAt: r.started_at, endedAt: r.ended_at, completed: r.completed,
});

// The API returns at most 1000 rows per request, so read in pages.
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Res<T[] | null>>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const rows = ok(await page(from, from + 999)) ?? [];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export async function loadAll() {
  const c = db();
  const [tasks, habits, rows, sessions, settings] = await Promise.all([
    fetchAll<TaskRow>((a, b) => c.from("tasks").select("*").order("created_at").order("id").range(a, b)),
    fetchAll<HabitRow>((a, b) => c.from("habits").select("*").is("archived_at", null).order("created_at").order("id").range(a, b)),
    fetchAll<{ habit_id: string; completed_on: string }>((a, b) => c.from("habit_completions").select("habit_id, completed_on").order("completed_on").order("id").range(a, b)),
    fetchAll<SessionRow>((a, b) => c.from("focus_sessions").select("*").order("started_at").order("id").range(a, b)),
    c.from("user_settings").select("theme").maybeSingle(),
  ]);
  const ids = new Set(habits.map((h) => h.id));
  const checkins: Record<string, string[]> = {};
  for (const r of rows) if (ids.has(r.habit_id)) (checkins[r.habit_id] ??= []).push(r.completed_on);
  return {
    tasks: tasks.map(taskFromRow), habits: habits.map(habitFromRow), checkins, sessions: sessions.map(sessionFromRow),
    theme: (ok(settings)?.theme ?? null) as Theme | null,
  };
}

const once = { onConflict: "habit_id,completed_on", ignoreDuplicates: true };
const completionRows = (habitId: string, dates: string[]) => dates.map((d) => ({ habit_id: habitId, completed_on: d }));

export const upsertTask = async (t: Task) => ok(await db().from("tasks").upsert(taskToRow(t)));
export const deleteTask = async (id: string) => ok(await db().from("tasks").delete().eq("id", id));
export const upsertHabit = async (h: Habit) => ok(await db().from("habits").upsert(habitToRow(h)));
export const deleteHabit = async (id: string) => ok(await db().from("habits").delete().eq("id", id)); // check-ins are removed by the database
export const addCheckin = async (habitId: string, day: string) => ok(await db().from("habit_completions").upsert(completionRows(habitId, [day]), once));
export const removeCheckin = async (habitId: string, day: string) => ok(await db().from("habit_completions").delete().eq("habit_id", habitId).eq("completed_on", day));
export const saveTheme = async (userId: string, theme: Theme) => ok(await db().from("user_settings").upsert({ user_id: userId, theme }));
export const insertSession = async (s: Session) =>
  ok(await db().from("focus_sessions").insert({ id: s.id, task_id: s.taskId, mode: s.mode, planned_seconds: s.plannedSeconds, started_at: s.startedAt, ended_at: s.endedAt, completed: s.completed }));

async function insertCheckins(habitId: string, dates: string[]) {
  const rows = completionRows(habitId, dates);
  for (let i = 0; i < rows.length; i += 500) ok(await db().from("habit_completions").upsert(rows.slice(i, i + 500), once));
}
export async function restoreHabit(h: Habit, dates: string[]) {
  await upsertHabit(h);
  await insertCheckins(h.id, dates);
}
export async function importAll(tasks: Task[], habits: Habit[], checkins: Record<string, string[]>) {
  if (tasks.length) ok(await db().from("tasks").upsert(tasks.map(taskToRow)));
  if (habits.length) ok(await db().from("habits").upsert(habits.map(habitToRow)));
  for (const h of habits) await insertCheckins(h.id, checkins[h.id] ?? []);
}
