import { describe, expect, it } from "vitest";
import type { Task } from "@/stores/data";
import { todayTasks } from "./todayTasks";

const t = (id: string, over: Partial<Task>): Task => ({ id, title: id, description: "", priority: "medium", category: "General", dueDate: "2026-12-13", dueTime: null, completedAt: null, reminderAt: null, ...over });
const now = new Date(2026, 11, 13, 14, 5); // Sunday 13 Dec 2026

describe("today's tasks", () => {
  it("counts tasks due today and overdue ones, with the completion percentage", () => {
    const r = todayTasks([t("a", {}), t("b", { dueDate: "2026-12-10" }), t("c", { completedAt: new Date(2026, 11, 13, 9).toISOString() })], now);
    expect([r.list.length, r.done, r.active.length, r.pct]).toEqual([3, 1, 2, 33]);
    expect(r.active.map((x) => x.id)).toEqual(["b", "a"]); // overdue first
  });
  it("ignores future tasks, tasks without a deadline, and tasks finished on another day", () => {
    const r = todayTasks([t("f", { dueDate: "2026-12-20" }), t("n", { dueDate: null }), t("y", { completedAt: new Date(2026, 11, 12, 9).toISOString() })], now);
    expect(r.list).toHaveLength(0);
    expect(r.pct).toBe(0);
  });
});
