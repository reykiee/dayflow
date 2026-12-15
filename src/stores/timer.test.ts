import { beforeEach, describe, expect, it, vi } from "vitest";
import { dueReminders } from "@/lib/reminders";

describe("reminders", () => {
  const task = (over: object) => ({ id: "t", title: "x", description: "", priority: "medium" as const, category: "General", dueDate: null, dueTime: null, completedAt: null, reminderAt: "2026-12-13T09:00:00.000Z", ...over });
  const now = new Date("2026-12-13T09:05:00.000Z");
  it("fires once the reminder time has passed", () => {
    expect(dueReminders([task({})], now, new Set())).toHaveLength(1);
  });
  it("skips finished tasks, future reminders, ones already shown and stale ones", () => {
    expect(dueReminders([task({ completedAt: "2026-12-13T08:00:00.000Z" })], now, new Set())).toHaveLength(0);
    expect(dueReminders([task({ reminderAt: "2026-12-13T10:00:00.000Z" })], now, new Set())).toHaveLength(0);
    expect(dueReminders([task({})], now, new Set(["t2026-12-13T09:00:00.000Z"]))).toHaveLength(0);
    expect(dueReminders([task({ reminderAt: "2026-12-10T09:00:00.000Z" })], now, new Set())).toHaveLength(0);
  });
});

describe("focus timer", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  it("is an end timestamp in the store, so it keeps counting when you change page", async () => {
    const { useTimer } = await import("./timer");
    useTimer.getState().start();
    expect(useTimer.getState().endsAt).toBeGreaterThan(Date.now());
  });
  it("logs each finished focus session and gives a long break after every 4th", async () => {
    const { useTimer } = await import("./timer");
    const { useFocus } = await import("./focus");
    for (let i = 1; i <= 4; i++) {
      useTimer.getState().start();
      useTimer.setState({ endsAt: Date.now() - 1000 }); // pretend the time ran out
      useTimer.getState().complete();
      expect(useTimer.getState().mode).toBe(i === 4 ? "long" : "short");
      useTimer.getState().switchMode("focus");
    }
    expect(useFocus.getState().sessions.filter((s) => s.mode === "focus")).toHaveLength(4);
  });
  it("never logs the same session twice", async () => {
    const { useTimer } = await import("./timer");
    const { useFocus } = await import("./focus");
    useTimer.getState().start();
    useTimer.setState({ endsAt: Date.now() - 1000 });
    useTimer.getState().complete();
    useTimer.getState().complete();
    expect(useFocus.getState().sessions).toHaveLength(1);
  });
});
