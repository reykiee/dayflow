import { format, getDayOfYear } from "date-fns";

/** Local calendar day as yyyy-MM-dd (never UTC, so late-night check-ins land on the right day). */
export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

export function greeting(d: Date) {
  const h = d.getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

const mottos = [
  "Make today count. Small steps, big progress.",
  "Start with the smallest task. Momentum does the rest.",
  "One thing finished beats ten things planned.",
  "Show up today. Future you will notice.",
  "Consistency is quiet, and it adds up.",
  "Progress beats perfection. Do the next small thing.",
  "Your habits are votes for who you are becoming.",
  "Rest is part of the plan. Then begin again.",
  "A clear list makes a calm mind.",
  "Finish one thing before you reach for the next.",
  "Today is a fresh page. Write something you are proud of.",
  "Little by little, a little becomes a lot.",
];

export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const motto = (d: Date) => mottos[getDayOfYear(d) % mottos.length];

/** 90000 ms -> "01:30" */
export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
