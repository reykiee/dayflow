import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { habitStats } from "@/lib/habits";
import { sanitize } from "@/stores/data";
import { habitToRow, taskFromRow, taskToRow } from "@/data/repo";
import { StrictMode } from "react";
import { cleanup, render } from "@testing-library/react";

// Opens every page with different kinds of saved data. A crash in any render fails the test.
const base = {
  tasks: [
    { id: "t1", title: "Task A", priority: "medium", category: "General", dueDate: "2026-12-20", completedAt: null },
    { id: "t2", title: "Task B", priority: "medium", category: "General", dueDate: "2026-12-13", completedAt: "2026-12-13T05:00:00.000Z" },
  ],
  habits: [{ id: "h1", name: "Read", icon: "✨", targetDays: [1, 2, 3, 4, 5, 6, 7], startDate: "2026-12-01" }],
  checkins: { h1: ["2026-12-12", "2026-12-13"] },
};
const seeds: Record<string, Record<string, string>> = {
  "no saved data": {},
  "data saved by v0.3": { "dayflow-data": JSON.stringify({ state: base, version: 0 }) },
  "data saved by v0.4+": { "dayflow-data": JSON.stringify({ state: { ...base, habits: [{ ...base.habits[0], description: "", color: "indigo" }] }, version: 2 }) },
};
const routes = ["/", "/tasks", "/habits", "/focus", "/stats", "/settings"];

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 13, 14, 5)); // Sunday, like the day it was reported
  // Newer Chrome versions return a Promise from scrollTo(). An effect that hands it back to React crashes the page.
  Element.prototype.scrollTo = () => Promise.resolve();
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

describe.each(Object.entries(seeds))("%s", (_name, seed) => {
  it.each(routes)("renders %s", async (path) => {
    vi.resetModules();
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    window.history.pushState({}, "", path);
    const { default: App } = await import("./App");
    const { findByRole, queryByText } = render(<StrictMode><App /></StrictMode>); // StrictMode = how npm run dev runs the app
    await findByRole("heading", { level: 1 });
    expect(queryByText(/Something went wrong/)).toBeNull(); // the error box must never appear
  });
});

// Data that should never exist but might (old versions, typos in date fields, manual edits).
const seed = (state: unknown, version = 2) => ({ "dayflow-data": JSON.stringify({ state, version }) });
const h = base.habits[0];
const malformed: Record<string, Record<string, string>> = {
  "start date typed as year 0026": seed({ ...base, habits: [{ ...h, startDate: "0026-12-13" }] }),
  "empty start date": seed({ ...base, habits: [{ ...h, startDate: "" }] }),
  "missing target days": seed({ ...base, habits: [{ ...h, targetDays: undefined }] }),
  "no check-ins object": seed({ tasks: base.tasks, habits: base.habits }),
  "check-ins not an array": seed({ ...base, checkins: { h1: "2026-12-13" } }),
  "habit without name or icon": seed({ ...base, habits: [{ id: "h1", targetDays: [1], startDate: "2026-12-01" }] }),
  "task with year 0026 deadline": seed({ ...base, tasks: [{ ...base.tasks[0], dueDate: "0026-12-13" }] }),
  "corrupt JSON": { "dayflow-data": "{oops" },
};
describe.each(Object.entries(malformed))("malformed: %s", (_name, data) => {
  it.each(["/", "/habits", "/tasks", "/stats"])("renders %s", async (path) => {
    vi.resetModules();
    localStorage.clear();
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
    window.history.pushState({}, "", path);
    const { default: App } = await import("./App");
    const { findByRole, queryByText } = render(<StrictMode><App /></StrictMode>); // StrictMode = how npm run dev runs the app
    await findByRole("heading", { level: 1 }, { timeout: 20_000 });
    expect(queryByText(/Something went wrong/)).toBeNull(); // the error box must never appear
  }, 60_000);
});

describe("safety nets", () => {
  it("shows a readable message instead of a blank page when a page crashes", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Boom = () => {
      throw new Error("boom");
    };
    const { getByText } = render(<ErrorBoundary><Boom /></ErrorBoundary>);
    getByText("boom");
  });
  it("repairs damaged saved data", () => {
    const out = sanitize({ habits: [{ id: "h", startDate: "0026-12-13", targetDays: [9, "x"] }], checkins: { h: ["2026-12-13", "nope", "0026-01-01"], gone: ["2026-12-13"] } });
    expect(out.habits[0].targetDays).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(out.habits[0].startDate >= "2000-01-01").toBe(true);
    expect(out.checkins).toEqual({ h: ["2026-12-13"] });
  });
});

describe("habit streaks", () => {
  const daily = { id: "h", name: "x", description: "", icon: "", color: "indigo", targetDays: [1, 2, 3, 4, 5, 6, 7], startDate: "2026-12-01" };
  const sunday = new Date(2026, 11, 13, 9);
  it("keeps today pending instead of breaking the streak", () => {
    const s = habitStats(daily, ["2026-12-10", "2026-12-11", "2026-12-12"], sunday);
    expect([s.current, s.longest]).toEqual([3, 3]);
  });
  it("breaks the streak after a missed scheduled day", () => {
    const s = habitStats(daily, ["2026-12-09", "2026-12-11", "2026-12-12", "2026-12-13"], sunday);
    expect([s.current, s.longest]).toEqual([3, 3]);
  });
  it("skips rest days", () => {
    const s = habitStats({ ...daily, targetDays: [1, 2, 3, 4, 5] }, ["2026-12-09", "2026-12-10", "2026-12-11"], sunday);
    expect(s.current).toBe(3);
  });
});

describe("database mapping", () => {
  it("round-trips a task and marks a finished one as completed", () => {
    const t = { id: "i", title: "A", description: "", priority: "high" as const, category: "Work", dueDate: "2026-12-20", completedAt: "2026-12-13T05:00:00.000Z", reminderAt: null, dueTime: "14:30" };
    const row = taskToRow(t);
    expect(row.status).toBe("completed");
    expect(taskFromRow(row)).toEqual(t);
    expect(taskFromRow({ ...row, due_time: "14:30:00" }).dueTime).toBe("14:30"); // the database returns seconds
    expect(taskToRow({ ...t, completedAt: null }).status).toBe("active");
  });
  it("derives the habit frequency from the chosen days", () => {
    const h = { id: "h", name: "x", description: "", icon: "", color: "indigo", targetDays: [1, 2, 3, 4, 5, 6, 7], startDate: "2026-12-01" };
    expect(habitToRow(h).frequency).toBe("daily");
    expect(habitToRow({ ...h, targetDays: [1, 3] }).frequency).toBe("custom");
  });
});

describe("daily overview", () => {
  const openAt = async (path: string) => {
    vi.resetModules();
    localStorage.clear();
    localStorage.setItem("dayflow-data", JSON.stringify({ state: base, version: 0 }));
    window.history.pushState({}, "", path);
    const { default: App } = await import("./App");
    return render(<StrictMode><App /></StrictMode>);
  };
  it("is shown on the Tasks page", async () => {
    const { findByText } = await openAt("/tasks");
    await findByText("Tasks today");
  });
  it("is not shown on Home any more", async () => {
    const { findByRole, queryByText } = await openAt("/");
    await findByRole("heading", { level: 1 });
    expect(queryByText("Tasks today")).toBeNull();
  });
});
