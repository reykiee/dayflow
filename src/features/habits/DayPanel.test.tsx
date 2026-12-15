import { useState, type ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

type Panel = ComponentType<{ day: string; onDay: (d: string) => void }>;
const habit = (id: string, name: string, over: object = {}) => ({ id, name, description: "", icon: "📚", color: "indigo", targetDays: [1, 2, 3, 4, 5, 6, 7], startDate: "2026-12-01", ...over });
const habits = [habit("h1", "Read"), habit("h2", "Run", { startDate: "2026-12-12" }), habit("h3", "Gym", { targetDays: [1, 3, 5] })]; // Gym: Mon, Wed, Fri

function Harness({ Panel, start }: { Panel: Panel; start: string }) {
  const [day, setDay] = useState(start);
  return <Panel day={day} onDay={setDay} />;
}

async function open(start: string, checkins: Record<string, string[]> = {}) {
  vi.resetModules();
  localStorage.clear();
  localStorage.setItem("dayflow-data", JSON.stringify({ state: { tasks: [], habits, checkins }, version: 2 }));
  const { DayPanel } = await import("./DayPanel");
  const { useData } = await import("@/stores/data");
  render(<Harness Panel={DayPanel} start={start} />);
  return useData;
}

describe("habit day panel", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 13, 14, 5)); // Sunday 13 Dec 2026
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows which habits were checked in on the chosen day (Thursday 10 Dec)", async () => {
    await open("2026-12-10", { h1: ["2026-12-10"] });
    expect(screen.getByText(/1\/3 checked in/)).toBeTruthy();
    expect(screen.getByText("Checked in")).toBeTruthy(); // Read
    expect(screen.getByText("Rest day")).toBeTruthy(); // Gym is Mon, Wed, Fri only
    expect(screen.getByText("Starts 12 Dec 2026")).toBeTruthy(); // Run has not started yet
  });

  it("checks in a past day and undoes it again", async () => {
    const store = await open("2026-12-09"); // Wednesday
    fireEvent.click(screen.getByRole("button", { name: "Check in Read" }));
    expect(store.getState().checkins.h1).toEqual(["2026-12-09"]);
    fireEvent.click(await screen.findByRole("button", { name: "Undo Read" }));
    expect(store.getState().checkins.h1).toEqual([]);
  });

  it("lets a habit start from an earlier day so that day can be logged", async () => {
    const store = await open("2026-12-09");
    fireEvent.click(screen.getByRole("button", { name: "Start Run from this day" }));
    expect(store.getState().habits.find((h) => h.id === "h2")?.startDate).toBe("2026-12-09");
    expect(await screen.findByRole("button", { name: "Check in Run" })).toBeTruthy();
  });

  it("offers no check-in on a rest day", async () => {
    await open("2026-12-10");
    expect(screen.queryByRole("button", { name: "Check in Gym" })).toBeNull();
  });

  it("never goes into the future and ignores impossible dates", async () => {
    await open("2026-12-13");
    const next = screen.getByRole("button", { name: "Next day" }) as HTMLButtonElement;
    const input = screen.getByLabelText("Pick a date") as HTMLInputElement;
    expect(next.disabled).toBe(true);
    expect(input.max).toBe("2026-12-13");
    fireEvent.change(input, { target: { value: "2026-12-20" } });
    fireEvent.change(input, { target: { value: "0026-12-13" } });
    expect(screen.getByText(/Sunday, 13 December 2026/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
    expect(screen.getByText(/Saturday, 12 December 2026/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Today" })).toBeTruthy();
  });
});
