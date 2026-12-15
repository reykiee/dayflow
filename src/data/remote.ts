import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";

/** True when signed in to a Supabase account. Otherwise the app runs in local mode. */
export const isRemote = () => !!supabase && !!useAuth.getState().user;

let reload: () => Promise<void> = async () => {};
export const onSaveFailed = (fn: () => Promise<void>) => {
  reload = fn;
};

/** Applies a change on screen right away, then saves it. Saving needs internet (offline mode is read-only).
 *  If saving fails, the data is reloaded from the account so the screen never disagrees with the database. */
export function mutate(local: () => void, save: () => Promise<unknown>) {
  if (!isRemote()) return local();
  if (!navigator.onLine) {
    toast.error("You're offline. Changes need an internet connection.");
    return;
  }
  local();
  save().catch((e: Error) => {
    toast.error(/due_time/.test(e.message) ? "Your database is missing the latest update. Run supabase/migrations/0002_task_due_time.sql in the Supabase SQL Editor." : `Could not save: ${e.message}`);
    void reload();
  });
}
