import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export interface AppUser { id: string; email: string }
const OWNER_KEY = "dayflow-owner"; // last signed-in user: lets the app open offline without asking for a login

export const useAuth = create<{ user: AppUser | null; ready: boolean }>(() => ({ user: null, ready: !supabase }));

function apply(session: Session | null, event?: string, networkError = false) {
  const saved = localStorage.getItem(OWNER_KEY);
  if (session) {
    localStorage.setItem(OWNER_KEY, session.user.id);
    useAuth.setState({ user: { id: session.user.id, email: session.user.email ?? "" }, ready: true });
  } else if (event !== "SIGNED_OUT" && saved && (networkError || !navigator.onLine)) {
    useAuth.setState({ user: { id: saved, email: "" }, ready: true }); // offline: the token cannot refresh, keep showing saved data
  } else {
    useAuth.setState({ user: null, ready: true });
  }
}

if (supabase) {
  if (localStorage.getItem(OWNER_KEY) && !navigator.onLine) apply(null); // offline start: do not wait for a refresh that cannot happen
  void supabase.auth.getSession().then(({ data, error }) => apply(data.session, undefined, error?.name === "AuthRetryableFetchError"));
  supabase.auth.onAuthStateChange((event, session) => {
    if (event !== "INITIAL_SESSION") apply(session, event);
  });
}
