import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import * as repo from "@/data/repo";
import { isRemote } from "@/data/remote";
import { uid } from "@/lib/utils";

export type Mode = "focus" | "short" | "long";
export const minutes: Record<Mode, number> = { focus: 25, short: 5, long: 15 };
export interface Session { id: string; mode: Mode; taskId: string | null; plannedSeconds: number; startedAt: string; endedAt: string; completed: boolean }

export const useFocus = create<{ sessions: Session[]; log: (s: Omit<Session, "id">) => void }>()(
  persist(
    (set) => ({
      sessions: [],
      log: (s) => {
        const session = { id: uid(), ...s };
        set((st) => ({ sessions: [...st.sessions, session] }));
        if (!isRemote()) return;
        if (!navigator.onLine) return void toast.error("Offline: this session was not saved to your account.");
        repo.insertSession(session).catch((e: Error) => toast.error(`Could not save the session: ${e.message}`));
      },
    }),
    { name: "dayflow-focus" },
  ),
);
