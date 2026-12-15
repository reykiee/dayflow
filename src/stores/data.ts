import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isValid, parseISO } from "date-fns";
import { habitColors } from "@/lib/colors";
import { dayKey } from "@/lib/dates";
import { uid } from "@/lib/utils";
import * as repo from "@/data/repo";
import { mutate } from "@/data/remote";

export type Priority = "low" | "medium" | "high";
export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  category: string;
  dueDate: string | null; // yyyy-MM-dd, local day
  dueTime: string | null; // HH:mm, local time. null = due at the end of that day
  completedAt: string | null;
  reminderAt: string | null; // optional reminder time (ISO)
}
export interface Habit {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  targetDays: number[]; // ISO weekdays: 1 = Monday ... 7 = Sunday (all 7 = every day)
  startDate: string;
}
export type TaskInput = { title: string } & Partial<Omit<Task, "id" | "title" | "completedAt">>;
export type HabitInput = { name: string } & Partial<Omit<Habit, "id" | "name">>;

interface DataState {
  owner: string | null; // account this data belongs to (null = local mode)
  tasks: Task[];
  habits: Habit[];
  checkins: Record<string, string[]>; // habitId -> dates (one entry per day, no duplicates)
  addTask: (input: TaskInput) => void; // dueDate undefined = today, null = no deadline
  updateTask: (id: string, patch: Partial<Omit<Task, "id" | "completedAt">>) => void;
  completeTask: (id: string) => void;
  undoTask: (id: string) => void;
  deleteTask: (id: string) => void;
  restoreTask: (task: Task) => void;
  addHabit: (input: HabitInput) => void;
  updateHabit: (id: string, patch: Partial<Omit<Habit, "id">>) => void;
  deleteHabit: (id: string) => void;
  restoreHabit: (habit: Habit, dates: string[]) => void;
  toggleCheckin: (habitId: string, date: string) => void;
}

const okDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= "2000-01-01" && v <= "2100-12-31" && isValid(parseISO(v));
const okTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const str = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Repairs saved data on every load, so an old or damaged record can never crash the app. */
export function sanitize(raw: unknown): Pick<DataState, "tasks" | "habits" | "checkins"> {
  const s = rec(raw);
  const tasks = arr(s.tasks).map((x): Task => {
    const t = rec(x);
    return {
      id: str(t.id, uid()), title: str(t.title, "Untitled task"), description: str(t.description, ""),
      priority: t.priority === "low" || t.priority === "high" ? t.priority : "medium",
      category: str(t.category, "General"), dueDate: okDay(t.dueDate) ? t.dueDate : null,
      dueTime: okDay(t.dueDate) && okTime(t.dueTime) ? t.dueTime : null,
      completedAt: typeof t.completedAt === "string" && isValid(new Date(t.completedAt)) ? t.completedAt : null,
      reminderAt: typeof t.reminderAt === "string" && isValid(new Date(t.reminderAt)) ? t.reminderAt : null,
    };
  });
  const habits = arr(s.habits).map((x): Habit => {
    const h = rec(x);
    const days = [...new Set(arr(h.targetDays).filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 7))].sort();
    return {
      id: str(h.id, uid()), name: str(h.name, "Habit"), description: str(h.description, ""), icon: str(h.icon, "") || "✨",
      color: typeof h.color === "string" && h.color in habitColors ? h.color : "indigo",
      targetDays: days.length ? days : [1, 2, 3, 4, 5, 6, 7], startDate: okDay(h.startDate) ? h.startDate : dayKey(new Date()),
    };
  });
  const ids = new Set(habits.map((h) => h.id));
  const checkins: Record<string, string[]> = {};
  for (const [id, v] of Object.entries(rec(s.checkins))) if (ids.has(id)) checkins[id] = [...new Set(arr(v).filter(okDay))];
  return { tasks, habits, checkins };
}

/** Signed in: every change is saved to the account (needs internet). Signed out: data stays in this browser. */
export const useData = create<DataState>()(
  persist(
    (set, get) => {
      const putTask = (next: Task) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === next.id ? next : t)) }));
      const task = (id: string) => get().tasks.find((t) => t.id === id);
      const change = (id: string, edit: (t: Task) => Task | null) => {
        const t = task(id);
        const next = t && edit(t);
        if (next) mutate(() => putTask(next), () => repo.upsertTask(next));
      };
      return {
        owner: null,
        tasks: [],
        habits: [],
        checkins: {},
        addTask: (i) => {
          const t: Task = { id: uid(), description: "", priority: "medium", category: "General", completedAt: null, reminderAt: null, dueTime: null, ...i, dueDate: i.dueDate === undefined ? dayKey(new Date()) : i.dueDate };
          mutate(() => set((s) => ({ tasks: [...s.tasks, t] })), () => repo.upsertTask(t));
        },
        updateTask: (id, patch) => change(id, (t) => ({ ...t, ...patch })),
        completeTask: (id) => change(id, (t) => (t.completedAt ? null : { ...t, completedAt: new Date().toISOString() })),
        undoTask: (id) => change(id, (t) => ({ ...t, completedAt: null })),
        deleteTask: (id) => mutate(() => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })), () => repo.deleteTask(id)),
        restoreTask: (t) => {
          if (!task(t.id)) mutate(() => set((s) => ({ tasks: [...s.tasks, t] })), () => repo.upsertTask(t));
        },
        addHabit: (i) => {
          const h: Habit = { id: uid(), description: "", icon: "✨", color: "indigo", targetDays: [1, 2, 3, 4, 5, 6, 7], startDate: dayKey(new Date()), ...i };
          mutate(() => set((s) => ({ habits: [...s.habits, h] })), () => repo.upsertHabit(h));
        },
        updateHabit: (id, patch) => {
          const h = get().habits.find((x) => x.id === id);
          if (!h) return;
          const next = { ...h, ...patch };
          mutate(() => set((s) => ({ habits: s.habits.map((x) => (x.id === id ? next : x)) })), () => repo.upsertHabit(next));
        },
        deleteHabit: (id) =>
          mutate(
            () => set((s) => ({ habits: s.habits.filter((h) => h.id !== id), checkins: Object.fromEntries(Object.entries(s.checkins).filter(([k]) => k !== id)) })),
            () => repo.deleteHabit(id),
          ),
        restoreHabit: (habit, dates) => {
          if (!get().habits.some((h) => h.id === habit.id)) mutate(() => set((s) => ({ habits: [...s.habits, habit], checkins: { ...s.checkins, [habit.id]: dates } })), () => repo.restoreHabit(habit, dates));
        },
        toggleCheckin: (habitId, date) => {
          const has = (get().checkins[habitId] ?? []).includes(date);
          mutate(
            () => set((s) => {
              const days = s.checkins[habitId] ?? [];
              return { checkins: { ...s.checkins, [habitId]: has ? days.filter((d) => d !== date) : [...days, date] } };
            }),
            () => (has ? repo.removeCheckin(habitId, date) : repo.addCheckin(habitId, date)),
          );
        },
      };
    },
    {
      name: "dayflow-data",
      version: 2,
      migrate: (persisted) => persisted as DataState, // older versions are repaired by merge() below
      merge: (persisted, current) => {
        const owner = rec(persisted).owner;
        return { ...current, ...sanitize(persisted), owner: typeof owner === "string" ? owner : null }; // runs on every load
      },
    },
  ),
);
