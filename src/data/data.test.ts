import { beforeEach, describe, expect, it, vi } from "vitest";

// A stand-in for the Supabase client: chainable query builder over in-memory rows.
function fakeClient(tables: Record<string, object[]>) {
  const builder = (rows: object[]) => {
    const b: Record<string, unknown> = {};
    for (const m of ["select", "order", "is", "eq"]) b[m] = () => b;
    b.range = (from: number, to: number) => Promise.resolve({ data: rows.slice(from, to + 1), error: null });
    b.maybeSingle = () => Promise.resolve({ data: { theme: "dark" }, error: null });
    return b;
  };
  return { auth: { getSession: () => new Promise(() => {}), onAuthStateChange: () => ({}) }, from: (t: string) => builder(tables[t] ?? []) };
}
const habit = { id: "h1", name: "x", description: "", icon: "", color: "indigo", target_days: [1, 2, 3, 4, 5, 6, 7], start_date: "2026-01-01" };

describe("data layer", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("reads every page, not just the first 1000 rows", async () => {
    const checkins = Array.from({ length: 2005 }, (_, i) => ({ habit_id: "h1", completed_on: `2026-01-${i}` }));
    vi.doMock("@/lib/supabase", () => ({ supabase: fakeClient({ habits: [habit], habit_completions: checkins }) }));
    const { loadAll } = await import("./repo");
    const data = await loadAll();
    expect(data.checkins.h1).toHaveLength(2005);
    expect(data.theme).toBe("dark");
  });

  it("signed in: shows the change at once, saves it, and reloads if saving fails", async () => {
    vi.doMock("@/lib/supabase", () => ({ supabase: fakeClient({}) }));
    vi.doMock("sonner", () => ({ toast: { error: vi.fn() } }));
    const { useAuth } = await import("@/stores/auth");
    const { mutate, onSaveFailed } = await import("./remote");
    useAuth.setState({ user: { id: "u", email: "u@x.com" }, ready: true });
    const reload = vi.fn(async () => {});
    onSaveFailed(reload);
    const local = vi.fn();
    mutate(local, () => Promise.reject(new Error("db down")));
    await new Promise((r) => setTimeout(r, 0));
    expect(local).toHaveBeenCalledOnce();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("signed in but offline: refuses to change or save anything (offline is read-only)", async () => {
    vi.doMock("@/lib/supabase", () => ({ supabase: fakeClient({}) }));
    vi.doMock("sonner", () => ({ toast: { error: vi.fn() } }));
    const { useAuth } = await import("@/stores/auth");
    const { mutate } = await import("./remote");
    useAuth.setState({ user: { id: "u", email: "u@x.com" }, ready: true });
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const local = vi.fn();
    const save = vi.fn(async () => {});
    mutate(local, save);
    expect(local).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("local mode (no Supabase keys): changes stay in the browser and nothing is sent", async () => {
    vi.doMock("@/lib/supabase", () => ({ supabase: null }));
    const { mutate } = await import("./remote");
    const local = vi.fn();
    const save = vi.fn(async () => {});
    mutate(local, save);
    expect(local).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
  });
});
