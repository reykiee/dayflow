import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";
import { useData } from "@/stores/data";
import { useFocus } from "@/stores/focus";
import { applyTheme, useUI } from "@/stores/ui";
import * as repo from "@/data/repo";
import { onSaveFailed } from "@/data/remote";

function clearLocal() {
  useData.setState({ tasks: [], habits: [], checkins: {}, owner: null });
  useFocus.setState({ sessions: [] });
}

async function load() {
  const user = useAuth.getState().user;
  if (!supabase || !user || !navigator.onLine) return;
  try {
    const remote = await repo.loadAll();
    const local = useData.getState();
    const hasLocal = local.owner === null && (local.tasks.length > 0 || local.habits.length > 0);
    if (hasLocal) {
      // Data created before signing in (local mode). Keep a copy, and offer to import it into an empty account.
      localStorage.setItem("dayflow-local-backup", JSON.stringify({ tasks: local.tasks, habits: local.habits, checkins: local.checkins }));
      const empty = remote.tasks.length === 0 && remote.habits.length === 0;
      if (empty && confirm(`Import the ${local.tasks.length} tasks and ${local.habits.length} habits saved in this browser into your account?`)) {
        await repo.importAll(local.tasks, local.habits, local.checkins);
        useData.setState({ owner: user.id });
        return;
      }
    }
    useData.setState({ tasks: remote.tasks, habits: remote.habits, checkins: remote.checkins, owner: user.id });
    useFocus.setState({ sessions: remote.sessions });
    if (remote.theme) {
      applyTheme(remote.theme);
      useUI.setState({ theme: remote.theme });
    }
  } catch (e) {
    toast.error(`Could not load your data: ${(e as Error).message}`);
  }
}

let running: Promise<void> | null = null;
export function refresh() {
  running ??= load().finally(() => {
    running = null;
  });
  return running;
}

export function initSync() {
  onSaveFailed(refresh);
  const onUser = (id: string | null) => {
    if (!id) return;
    const owner = useData.getState().owner;
    if (owner && owner !== id) clearLocal(); // another account used this browser before: never show their data
    void refresh();
  };
  useAuth.subscribe((s, prev) => {
    if (s.user?.id !== prev.user?.id) onUser(s.user?.id ?? null);
  });
  addEventListener("online", () => void refresh());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void refresh(); // pick up changes made on another device
  });
  onUser(useAuth.getState().user?.id ?? null);
}

export async function signOut() {
  await supabase?.auth.signOut({ scope: "local" }).catch(() => {});
  for (const k of Object.keys(localStorage)) if (/^sb-.*-auth-token/.test(k) || k === "dayflow-owner") localStorage.removeItem(k); // also works offline
  clearLocal();
  useAuth.setState({ user: null });
}
