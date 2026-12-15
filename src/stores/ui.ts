import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as repo from "@/data/repo";
import { isRemote } from "@/data/remote";
import { useAuth } from "@/stores/auth";

export type Theme = "light" | "dark" | "system";

export function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export const useUI = create<{ theme: Theme; setTheme: (t: Theme) => void }>()(
  persist(
    (set) => ({
      theme: "system",
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
        const user = useAuth.getState().user;
        if (isRemote() && user && navigator.onLine) void repo.saveTheme(user.id, theme).catch(() => {}); // a preference: failing to sync it is not worth an error
      },
    }),
    { name: "dayflow-ui" },
  ),
);
