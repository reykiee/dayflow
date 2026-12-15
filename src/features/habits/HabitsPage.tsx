import { useState } from "react";
import { getISODay } from "date-fns";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, IconButton, field } from "@/components/ui";
import { Heatmap } from "@/components/Heatmap";
import { DayPanel } from "@/features/habits/DayPanel";
import { useData, type Habit } from "@/stores/data";
import { habitStats } from "@/lib/habits";
import { colorOf, habitColors } from "@/lib/colors";
import { useNow } from "@/lib/useNow";
import { dayKey, weekdays } from "@/lib/dates";
import { cn } from "@/lib/utils";

const ALL = [1, 2, 3, 4, 5, 6, 7];
type Draft = { name: string; icon: string; description: string; color: string; targetDays: number[]; startDate: string };
const blank = (): Draft => ({ name: "", icon: "", description: "", color: "indigo", targetDays: ALL, startDate: dayKey(new Date()) });

function HabitForm({ initial, submitLabel, onSubmit, onCancel }: { initial?: Draft; submitLabel: string; onSubmit: (d: Draft) => void; onCancel?: () => void }) {
  const [d, setD] = useState<Draft>(initial ?? blank());
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const everyDay = d.targetDays.length === 7;
  const toggleDay = (n: number) => set("targetDays", d.targetDays.includes(n) ? d.targetDays.filter((x) => x !== n) : [...d.targetDays, n].sort());
  const valid = !!d.name.trim() && d.targetDays.length > 0 && !!d.startDate;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({ ...d, name: d.name.trim(), icon: d.icon.trim() || "✨", description: d.description.trim() });
        if (!initial) setD(blank());
      }}
    >
      <div className="flex gap-2">
        <input className={cn(field, "w-14 shrink-0 px-0 text-center")} value={d.icon} onChange={(e) => set("icon", Array.from(e.target.value).slice(0, 2).join(""))} placeholder="✨" aria-label="Emoji" />
        <input className={cn(field, "min-w-0 flex-1")} value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={80} placeholder="Habit name, e.g. Read 10 pages" aria-label="Habit name" />
      </div>
      <input className={cn(field, "w-full")} value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={200} placeholder="Description (optional)" aria-label="Description" />
      <div className="flex flex-wrap items-center gap-2">
        <select className={field} value={everyDay ? "daily" : "custom"} onChange={(e) => set("targetDays", e.target.value === "daily" ? ALL : [1, 2, 3, 4, 5])} aria-label="Frequency">
          <option value="daily">Every day</option>
          <option value="custom">Specific days</option>
        </select>
        {!everyDay &&
          weekdays.map((w, i) => (
            <button key={w} type="button" aria-pressed={d.targetDays.includes(i + 1)} onClick={() => toggleDay(i + 1)} className={cn("h-8 rounded-lg px-2.5 text-xs font-medium", d.targetDays.includes(i + 1) ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted")}>
              {w}
            </button>
          ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-2" role="radiogroup" aria-label="Color">
          {Object.entries(habitColors).map(([k, hex]) => (
            <button key={k} type="button" role="radio" aria-checked={d.color === k} aria-label={k} onClick={() => set("color", k)} style={{ background: hex }} className={cn("size-6 rounded-full", d.color === k && "ring-2 ring-fg ring-offset-2 ring-offset-surface")} />
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          Start
          <input className={field} type="date" min="2000-01-01" max="2100-12-31" value={d.startDate} onChange={(e) => set("startDate", e.target.value)} />
        </label>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={!valid}>{submitLabel}</Button>
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

export default function HabitsPage() {
  const { habits, checkins, addHabit, updateHabit, deleteHabit, restoreHabit, toggleCheckin } = useData();
  const now = useNow();
  const today = dayKey(now);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [day, setDay] = useState(today); // the day shown in the day details (tap a heatmap square or pick a date)

  const isOn = (h: Habit) => !!checkins[h.id]?.includes(today);
  const doneCount = habits.filter(isOn).length;
  const counts: Record<string, number> = {};
  for (const h of habits) for (const k of checkins[h.id] ?? []) counts[k] = (counts[k] ?? 0) + 1;
  const firstYear = Math.min(now.getFullYear(), ...Object.keys(counts).map((k) => Number(k.slice(0, 4))));

  const remove = (h: Habit) => {
    const dates = checkins[h.id] ?? [];
    deleteHabit(h.id);
    toast(`Deleted: ${h.name}`, { action: { label: "Undo", onClick: () => restoreHabit(h, dates) } });
  };

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">Habit Tracker</h1>
          <p className="text-muted">Habits stay until you delete them.{habits.length > 0 && ` ${doneCount}/${habits.length} checked in today.`}</p>
        </div>
        <Button onClick={() => setAdding(!adding)} variant={adding ? "outline" : "primary"}><Plus className="size-4" />{adding ? "Close" : "New habit"}</Button>
      </header>

      {adding && (
        <Card>
          <HabitForm submitLabel="Add habit" onSubmit={(d) => addHabit(d)} />
        </Card>
      )}

      <Card>
        <h2 className="mb-1 font-semibold">Your habits</h2>
        {habits.length === 0 ? (
          <p className="py-2 text-sm text-muted">No habits yet. Tap "New habit", then check in each day.</p>
        ) : (
          <ul className="divide-y divide-line">
            {habits.map((h) => {
              const on = isOn(h);
              const s = habitStats(h, checkins[h.id] ?? [], now);
              const stats: [string, string | number][] = [["Current streak", s.current], ["Longest streak", s.longest], ["Total check-ins", s.total], ["Completion rate", `${s.rate}%`], ["Last 7 days", `${s.week}%`], ["Last 30 days", `${s.month}%`]];
              return (
                <li key={h.id} className="py-3">
                  {editing === h.id ? (
                    <HabitForm
                      initial={{ name: h.name, icon: h.icon, description: h.description, color: h.color, targetDays: h.targetDays, startDate: h.startDate }}
                      submitLabel="Save"
                      onCancel={() => setEditing(null)}
                      onSubmit={(d) => {
                        updateHabit(h.id, d);
                        setEditing(null);
                      }}
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl text-lg" style={{ background: `${colorOf(h.color)}26` }} aria-hidden>{h.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className={cn("truncate text-sm font-medium", on && "text-muted")}>{h.name}</p>
                          <p className="truncate text-xs text-muted">{s.current > 0 ? `🔥 ${s.current} streak` : "No streak yet"} · {h.targetDays.length === 7 ? "Every day" : h.targetDays.map((n) => weekdays[n - 1]).join(" ")}</p>
                        </div>
                        {h.targetDays.includes(getISODay(now)) ? (
                          <Button variant={on ? "outline" : "primary"} className="h-8 px-3" aria-pressed={on} onClick={() => toggleCheckin(h.id, today)}>{on ? "Undo" : "Check in"}</Button>
                        ) : (
                          <span className="text-xs text-muted">Rest day</span>
                        )}
                        <IconButton label={open === h.id ? "Hide details" : "Show details"} onClick={() => setOpen(open === h.id ? null : h.id)}>
                          {open === h.id ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                        </IconButton>
                      </div>
                      {open === h.id && (
                        <div className="mt-3 space-y-3 rounded-xl bg-surface-2/60 p-3">
                          {h.description && <p className="text-sm text-muted">{h.description}</p>}
                          <dl className="grid grid-cols-3 gap-3 text-center">
                            {stats.map(([label, value]) => (
                              <div key={label}>
                                <dd className="text-lg font-bold tabular-nums">{value}</dd>
                                <dt className="text-xs text-muted">{label}</dt>
                              </div>
                            ))}
                          </dl>
                          <div className="flex gap-2">
                            <Button variant="outline" className="h-8 px-3" onClick={() => setEditing(h.id)}>Edit</Button>
                            <Button variant="outline" className="h-8 px-3" onClick={() => remove(h)}>Delete</Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <Heatmap counts={counts} total={habits.length} firstYear={firstYear} selected={day} onSelect={setDay} />
        <div className="mt-4 border-t border-line pt-4">
          <DayPanel day={day} onDay={setDay} />
        </div>
      </Card>
    </div>
  );
}
