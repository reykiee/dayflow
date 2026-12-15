import { describe, expect, it } from "vitest";
import { sanitize } from "@/stores/data";
import { dueKey, remaining } from "./remaining";

const at = (h: number, m = 0) => new Date(2026, 11, 13, h, m); // Sunday 13 Dec 2026

describe("deadline with a time", () => {
  it("counts down to the chosen time", () => {
    expect(remaining("2026-12-13", "17:30", at(15, 10))).toEqual({ label: "2h 20m left", tone: "soon" });
    expect(remaining("2026-12-13", "15:45", at(15, 10))).toEqual({ label: "35m left", tone: "soon" });
  });
  it("says how long ago the time passed", () => {
    expect(remaining("2026-12-13", "13:00", at(15, 10))).toEqual({ label: "Overdue 2h 10m", tone: "overdue" });
    expect(remaining("2026-12-11", "13:00", at(15, 10)).label).toBe("Overdue 2 days");
  });
  it("uses hours when the deadline is within a day, even if it is tomorrow", () => {
    expect(remaining("2026-12-14", "09:00", at(23)).label).toBe("10h 0m left");
    expect(remaining("2026-12-14", "14:00", at(8)).label).toBe("Tomorrow");
  });
});

describe("deadline without a time (as before: due at the end of the day)", () => {
  it("keeps the old labels", () => {
    expect(remaining("2026-12-13", null, at(23, 30))).toEqual({ label: "Today · 30m left", tone: "soon" });
    expect(remaining("2026-12-12", null, at(9)).label).toBe("Overdue 1 day");
    expect(remaining("2026-12-14", null, at(9)).label).toBe("Tomorrow");
    expect(remaining("2026-12-20", null, at(9))).toEqual({ label: "7 days left", tone: "ok" });
  });
});

describe("sorting and saved data", () => {
  it("sorts by date, then time; no time counts as end of day; no deadline last", () => {
    const k = (dueDate: string | null, dueTime: string | null) => dueKey({ dueDate, dueTime });
    const list = [k("2026-12-14", null), k(null, null), k("2026-12-14", "09:00"), k("2026-12-13", "20:00")];
    expect(list.sort()).toEqual([k("2026-12-13", "20:00"), k("2026-12-14", "09:00"), k("2026-12-14", null), k(null, null)]);
  });
  it("drops an invalid time, or a time without a date", () => {
    const out = sanitize({ tasks: [{ id: "a", dueDate: "2026-12-13", dueTime: "25:99" }, { id: "b", dueDate: null, dueTime: "09:00" }, { id: "c", dueDate: "2026-12-13", dueTime: "09:00" }] });
    expect(out.tasks.map((t) => t.dueTime)).toEqual([null, null, "09:00"]);
  });
});
