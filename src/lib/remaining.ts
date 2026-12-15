import { differenceInCalendarDays, endOfDay, parse, parseISO } from "date-fns";
import type { Task } from "@/stores/data";

export type Tone = "overdue" | "soon" | "ok";

/** The moment a task is due: the chosen time on the due date, or the end of that day when no time is set. */
export const deadlineOf = (due: string, time: string | null) => (time ? parse(`${due} ${time}`, "yyyy-MM-dd HH:mm", new Date()) : endOfDay(parseISO(due)));

/** Sort key: date, then time (no time = end of day). Tasks without a deadline sort last. */
export const dueKey = (t: Pick<Task, "dueDate" | "dueTime">) => (t.dueDate ? `${t.dueDate} ${t.dueTime ?? "23:59"}` : "9999");

const span = (mins: number) => (mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`);
const plural = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

export function remaining(due: string, time: string | null, now: Date): { label: string; tone: Tone } {
  const deadline = deadlineOf(due, time);
  const ms = deadline.getTime() - now.getTime();
  const days = differenceInCalendarDays(deadline, now);
  if (ms < 0) {
    const mins = Math.floor(-ms / 60000);
    if (!time || mins >= 1440) return { label: `Overdue ${plural(time ? Math.floor(mins / 1440) : -days)}`, tone: "overdue" };
    return { label: `Overdue ${span(Math.max(1, mins))}`, tone: "overdue" };
  }
  const mins = Math.max(1, Math.ceil(ms / 60000));
  if (time ? ms < 86_400_000 : days === 0) return { label: time ? `${span(mins)} left` : `Today · ${span(mins)} left`, tone: "soon" };
  if (days === 1) return { label: "Tomorrow", tone: "soon" };
  return { label: `${days} days left`, tone: days <= 3 ? "soon" : "ok" };
}
