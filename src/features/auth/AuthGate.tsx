import { useState, type ReactNode } from "react";
import { Button, Card, field } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";
import { cn } from "@/lib/utils";

function LoginPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async () => {
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    const { data, error } = mode === "in" ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMsg({ text: error.message, error: true });
    else if (mode === "up" && !data.session) setMsg({ text: "Account created. Check your email to confirm it, then sign in.", error: false });
  };

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-sm space-y-4 p-6">
        <p className="text-xl font-extrabold tracking-tight">dayflow<span className="text-accent">.</span></p>
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
          <p className="text-sm text-muted">You stay signed in on this device until you sign out.</p>
        </div>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <input className={cn(field, "w-full")} type="email" required autoComplete="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={cn(field, "w-full")} type="password" required minLength={mode === "up" ? 8 : undefined} autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder={mode === "up" ? "Password (8+ characters)" : "Password"} aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {msg && <p role="alert" className={cn("text-sm", msg.error ? "text-danger" : "text-ok")}>{msg.text}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
        </form>
        <button type="button" className="text-sm text-accent" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
          {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </Card>
    </main>
  );
}

/** Local mode (no Supabase keys): open the app. Otherwise show the login page until someone is signed in. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!supabase) return children;
  if (!ready) return <p className="grid min-h-dvh place-items-center text-muted">Loading…</p>;
  return user ? children : <LoginPage />;
}
