import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import { minutes, useFocus, type Mode } from "@/stores/focus";
import { dayKey } from "@/lib/dates";
import { notify } from "@/lib/notify";

interface TimerState {
  mode: Mode;
  taskId: string;
  left: number; // ms left while paused
  endsAt: number | null; // end timestamp while running: it keeps counting across page changes and reloads
  startedAt: string | null;
  switchMode: (m: Mode) => void;
  setTask: (id: string) => void;
  start: () => void;
  pause: () => void;
  complete: () => void;
}

export const useTimer = create<TimerState>()(
  persist(
    (set, get) => ({
      mode: "focus", taskId: "", left: minutes.focus * 60_000, endsAt: null, startedAt: null,
      switchMode: (mode) => set({ mode, endsAt: null, startedAt: null, left: minutes[mode] * 60_000 }),
      setTask: (taskId) => set({ taskId }),
      start: () => {
        const s = get();
        set({ startedAt: s.startedAt ?? new Date().toISOString(), endsAt: Date.now() + s.left });
      },
      pause: () => {
        const { endsAt } = get();
        if (endsAt) set({ left: Math.max(0, endsAt - Date.now()), endsAt: null });
      },
      complete: () => {
        const { mode, taskId, endsAt, startedAt, switchMode } = get();
        if (!endsAt) return; // only a running timer can finish, and only once
        const endedAt = new Date(Math.min(Date.now(), endsAt)).toISOString();
        const today = dayKey(new Date());
        const before = useFocus.getState().sessions.filter((s) => s.completed && s.mode === "focus" && dayKey(new Date(s.endedAt)) === today).length;
        useFocus.getState().log({ mode, taskId: mode === "focus" && taskId ? taskId : null, plannedSeconds: minutes[mode] * 60, startedAt: startedAt ?? endedAt, endedAt, completed: true });
        const msg = mode === "focus" ? "Focus session complete. Time for a break." : "Break over. Ready to focus?";
        toast(msg);
        void notify("dayflow.", msg);
        switchMode(mode === "focus" ? ((before + 1) % 4 === 0 ? "long" : "short") : "focus");
      },
    }),
    {
      name: "dayflow-timer",
      merge: (persisted, current) => {
        const s = (persisted ?? {}) as Partial<TimerState>;
        const mode: Mode = s.mode && s.mode in minutes ? s.mode : "focus";
        const full = minutes[mode] * 60_000;
        return {
          ...current, mode,
          taskId: typeof s.taskId === "string" ? s.taskId : "",
          left: typeof s.left === "number" && s.left >= 0 && s.left <= full ? s.left : full,
          endsAt: typeof s.endsAt === "number" ? s.endsAt : null,
          startedAt: typeof s.startedAt === "string" ? s.startedAt : null,
        };
      },
    },
  ),
);
