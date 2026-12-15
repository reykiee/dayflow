import { differenceInCalendarDays, eachDayOfInterval, getISODay, parseISO } from "date-fns";
import { dayKey } from "@/lib/dates";
import type { Habit } from "@/stores/data";

export interface HabitStats { current: number; longest: number; total: number; rate: number; week: number; month: number }

/** Streaks use the habit's scheduled days only: rest days are skipped and never break a streak,
 *  and today stays "pending" (it does not break the streak) until the day is over. */
export function habitStats(h: Habit, dates: string[], today: Date): HabitStats {
  const done = new Set(dates);
  const tk = dayKey(today);
  const start = parseISO(h.startDate);
  const days = differenceInCalendarDays(today, start) < 0 ? [] : eachDayOfInterval({ start, end: today }).filter((d) => h.targetDays.includes(getISODay(d)));

  let longest = 0;
  let run = 0;
  for (const d of days) {
    const k = dayKey(d);
    if (done.has(k)) longest = Math.max(longest, ++run);
    else if (k !== tk) run = 0;
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const k = dayKey(days[i]);
    if (done.has(k)) current++;
    else if (k !== tk) break;
  }
  const rate = (ds: Date[]) => {
    const past = ds.filter((d) => dayKey(d) !== tk || done.has(tk)); // today counts only once it is done
    return past.length ? Math.round((past.filter((d) => done.has(dayKey(d))).length / past.length) * 100) : 0;
  };
  return {
    current, longest, total: dates.length, rate: rate(days),
    week: rate(days.filter((d) => differenceInCalendarDays(today, d) < 7)),
    month: rate(days.filter((d) => differenceInCalendarDays(today, d) < 30)),
  };
}
