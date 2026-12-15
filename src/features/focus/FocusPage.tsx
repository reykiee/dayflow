import { Button, Card, field } from "@/components/ui";
import { useData } from "@/stores/data";
import { minutes, useFocus, type Mode } from "@/stores/focus";
import { useTimer } from "@/stores/timer";
import { clock, dayKey } from "@/lib/dates";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/utils";

const modes: { id: Mode; label: string }[] = [{ id: "focus", label: "Focus" }, { id: "short", label: "Short break" }, { id: "long", label: "Long break" }];
const R = 96;
const C = 2 * Math.PI * R;

export default function FocusPage() {
  const sessions = useFocus((s) => s.sessions);
  const tasks = useData((s) => s.tasks).filter((t) => !t.completedAt);
  const { mode, taskId, left, endsAt, switchMode, setTask, start, pause } = useTimer();
  const now = useNow(250);

  const today = dayKey(now);
  const doneToday = sessions.filter((s) => s.completed && s.mode === "focus" && dayKey(new Date(s.endedAt)) === today);
  const total = minutes[mode] * 60_000;
  const remaining = endsAt ? Math.max(0, endsAt - now.getTime()) : left;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Focus</h1>
        <p className="text-muted">Pomodoro: 25 minutes focus, 5 minutes break, 15 minutes after every 4th session. The timer keeps running while you use other pages.</p>
      </header>

      <Card className="flex flex-col items-center gap-6 py-8">
        <div role="tablist" className="flex gap-1 rounded-xl bg-surface-2 p-1 text-sm font-medium">
          {modes.map((m) => (
            <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} onClick={() => switchMode(m.id)} className={cn("rounded-lg px-3 py-1.5 transition-colors", mode === m.id ? "bg-surface shadow-sm" : "text-muted")}>
              {m.label}
            </button>
          ))}
        </div>

        <div className="relative size-56">
          <svg viewBox="0 0 220 220" className="size-full -rotate-90" aria-hidden>
            <circle cx="110" cy="110" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
            <circle cx="110" cy="110" r={R} fill="none" stroke="var(--accent)" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (remaining / total)} />
          </svg>
          <p className="absolute inset-0 grid place-items-center text-5xl font-extrabold tabular-nums" role="timer" aria-live="off">{clock(remaining)}</p>
        </div>

        {mode === "focus" && tasks.length > 0 && (
          <select className={cn(field, "max-w-full")} value={taskId} onChange={(e) => setTask(e.target.value)} aria-label="Task to focus on">
            <option value="">No task selected</option>
            {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        )}

        <div className="flex gap-2">
          {endsAt ? <Button onClick={pause}>Pause</Button> : <Button onClick={start}>{left < total ? "Resume" : "Start"}</Button>}
          <Button variant="outline" onClick={() => switchMode(mode)}>Reset</Button>
        </div>
      </Card>

      <Card className="grid grid-cols-3 gap-3 text-center">
        {([["Sessions today", doneToday.length], ["Focus minutes today", Math.round(doneToday.reduce((n, s) => n + s.plannedSeconds, 0) / 60)], ["Sessions all time", sessions.filter((s) => s.completed && s.mode === "focus").length]] as const).map(([l, v]) => (
          <div key={l}>
            <p className="text-2xl font-extrabold tabular-nums">{v}</p>
            <p className="text-xs text-muted">{l}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}
