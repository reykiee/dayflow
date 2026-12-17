import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Bell, Check, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, IconButton, field } from "@/components/ui";
import { Remaining } from "@/components/Remaining";
import { Stat } from "@/components/Stat";
import { dueKey } from "@/lib/remaining";
import { todayTasks } from "@/lib/todayTasks";
import { useData, type Priority, type Task } from "@/stores/data";
import { useNow } from "@/lib/useNow";
import { dayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Draft = { title: string; description: string; dueDate: string; dueTime: string; priority: Priority; category: string; reminder: string };
const blank = (): Draft => ({ title: "", description: "", dueDate: "", dueTime: "", priority: "medium", category: "", reminder: "" });
const toInput = ({ reminder, ...d }: Draft) => ({ ...d, dueDate: d.dueDate || null, dueTime: d.dueDate && d.dueTime ? d.dueTime : null, reminderAt: reminder ? new Date(reminder).toISOString() : null });
const prioLabel: Record<Priority, string> = { high: "High", medium: "Medium", low: "Low" };
const prioTone: Record<Priority, string> = { high: "text-danger", medium: "text-warn", low: "text-muted" };
const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const labels = { all: "All", today: "Today", upcoming: "Upcoming", done: "Completed" } as const;
const empty = { all: "No active tasks. Add one with a deadline.", today: "Nothing due today. Enjoy!", upcoming: "No upcoming deadlines.", done: "Nothing completed yet." };

function TaskForm({ initial, submitLabel, onSubmit, onCancel }: { initial?: Draft; submitLabel: string; onSubmit: (d: Draft) => void; onCancel?: () => void }) {
  const [d, setD] = useState<Draft>(initial ?? blank());
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.title.trim()) return;
        onSubmit({ ...d, title: d.title.trim(), description: d.description.trim(), category: d.category.trim() || "General" });
        if (!initial) setD(blank());
      }}
    >
      <input className={cn(field, "w-full")} value={d.title} onChange={(e) => set("title", e.target.value)} maxLength={200} placeholder="Task title" aria-label="Task title" />
      <textarea className={cn(field, "h-auto w-full resize-none py-2")} rows={2} value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} placeholder="Description (optional)" aria-label="Description" />
      <div className="flex flex-wrap gap-2">
        <input className={field} type="date" min="2000-01-01" max="2100-12-31" value={d.dueDate} onChange={(e) => setD((p) => ({ ...p, dueDate: e.target.value, dueTime: e.target.value ? p.dueTime : "" }))} aria-label="Deadline date" />
        <input className={cn(field, "disabled:opacity-50")} type="time" value={d.dueTime} disabled={!d.dueDate} onChange={(e) => set("dueTime", e.target.value)} aria-label="Deadline time" title="Deadline time (optional)" />
        <select className={field} value={d.priority} onChange={(e) => set("priority", e.target.value as Priority)} aria-label="Priority">
          <option value="low">Low priority</option>
          <option value="medium">Medium priority</option>
          <option value="high">High priority</option>
        </select>
        <input className={cn(field, "min-w-[8rem] flex-1")} list="task-categories" value={d.category} onChange={(e) => set("category", e.target.value)} maxLength={40} placeholder="Category" aria-label="Category" />
        <input className={field} type="datetime-local" value={d.reminder} onChange={(e) => set("reminder", e.target.value)} aria-label="Reminder" title="Reminder (optional)" />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={!d.title.trim()}>{submitLabel}</Button>
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

export default function TasksPage() {
  const { tasks, addTask, updateTask, completeTask, undoTask, deleteTask, restoreTask } = useData();
  const now = useNow();
  const today = dayKey(now);
  const [view, setView] = useState<keyof typeof labels>("all");
  const [sort, setSort] = useState<"due" | "priority">("due");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const overview = todayTasks(tasks, now);

  const open = tasks.filter((t) => !t.completedAt);
  const groups = {
    all: open,
    today: open.filter((t) => t.dueDate && t.dueDate <= today), // due today or overdue
    upcoming: open.filter((t) => t.dueDate && t.dueDate > today),
    done: tasks.filter((t) => t.completedAt),
  };
  const byDue = (a: Task, b: Task) => dueKey(a).localeCompare(dueKey(b));
  const byPrio = (a: Task, b: Task) => rank[a.priority] - rank[b.priority];
  const list = [...groups[view]].sort(
    view === "done" ? (a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "") : sort === "due" ? (a, b) => byDue(a, b) || byPrio(a, b) : (a, b) => byPrio(a, b) || byDue(a, b),
  );

  const finish = (t: Task) => {
    completeTask(t.id);
    toast(`Done: ${t.title}`, { action: { label: "Undo", onClick: () => undoTask(t.id) } });
  };
  const remove = (t: Task) => {
    deleteTask(t.id);
    toast(`Deleted: ${t.title}`, { action: { label: "Undo", onClick: () => restoreTask(t) } });
  };

  return (
    <div className="space-y-6">
      <datalist id="task-categories">{["Personal", "Work", "Study", "Health"].map((c) => <option key={c} value={c} />)}</datalist>
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">My Tasks</h1>
          <p className="text-muted">Set a deadline and watch the time left.</p>
        </div>
        <Button onClick={() => setAdding(!adding)} variant={adding ? "outline" : "primary"}><Plus className="size-4" />{adding ? "Close" : "New task"}</Button>
      </header>

      <section aria-label="Today's overview" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Tasks today" value={overview.list.length} />
        <Stat label="Completed" value={overview.done} />
        <Stat label="Remaining" value={overview.active.length} />
        <Stat label="Completion" value={`${overview.pct}%`} progress={overview.pct} />
      </section>

      {adding && (
        <Card>
          <TaskForm submitLabel="Add task" onSubmit={(d) => addTask(toInput(d))} />
        </Card>
      )}

      <Card>
        <div role="tablist" className="mb-3 grid grid-cols-4 gap-1 rounded-xl bg-surface-2 p-1 text-xs font-medium sm:text-sm">
          {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={cn("rounded-lg px-1 py-1.5 transition-colors", view === k ? "bg-surface shadow-sm" : "text-muted")}>
              {labels[k]} <span className="tabular-nums text-muted">{groups[k].length}</span>
            </button>
          ))}
        </div>
        {view !== "done" && (
          <label className="mb-1 flex items-center justify-end gap-2 text-xs text-muted">
            Sort by
            <select className={cn(field, "h-8 text-xs")} value={sort} onChange={(e) => setSort(e.target.value as "due" | "priority")}>
              <option value="due">Deadline</option>
              <option value="priority">Priority</option>
            </select>
          </label>
        )}

        {list.length === 0 ? (
          <p className="py-2 text-sm text-muted">{empty[view]}</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((t) => (
              <li key={t.id} className="py-3">
                {editing === t.id ? (
                  <TaskForm
                    initial={{ title: t.title, description: t.description, dueDate: t.dueDate ?? "", dueTime: t.dueTime ?? "", priority: t.priority, category: t.category, reminder: t.reminderAt ? format(parseISO(t.reminderAt), "yyyy-MM-dd'T'HH:mm") : "" }}
                    submitLabel="Save"
                    onCancel={() => setEditing(null)}
                    onSubmit={(d) => {
                      updateTask(t.id, toInput(d));
                      setEditing(null);
                    }}
                  />
                ) : (
                  <div className="flex items-start gap-3">
                    {t.completedAt ? (
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ok/15 text-ok"><Check className="size-4" /></span>
                    ) : (
                      <button type="button" onClick={() => finish(t)} aria-label={`Mark "${t.title}" as done`} className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-line text-transparent transition-colors hover:border-ok hover:text-ok focus-visible:outline-2 focus-visible:outline-accent">
                        <Check className="size-4" />
                      </button>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className={cn("break-words text-sm", t.completedAt && "text-muted line-through")}>{t.title}</p>
                      {t.description && <p className="line-clamp-2 text-xs text-muted">{t.description}</p>}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {t.completedAt ? <span className="text-xs text-muted">Done {format(parseISO(t.completedAt), "d MMM yyyy, HH:mm")}</span> : <Remaining due={t.dueDate} time={t.dueTime} now={now} />}
                        <span className={cn("text-xs font-medium", prioTone[t.priority])}>{prioLabel[t.priority]}</span>
                        <span className="text-xs text-muted">· {t.category}</span>
                        {t.reminderAt && !t.completedAt && (
                          <span className="flex items-center gap-1 text-xs text-muted"><Bell className="size-3" />{format(parseISO(t.reminderAt), "d MMM, HH:mm")}</span>
                        )}
                      </div>
                    </div>
                    {t.completedAt ? (
                      <IconButton label={`Move ${t.title} back to active`} onClick={() => undoTask(t.id)}><Undo2 className="size-4" /></IconButton>
                    ) : (
                      <IconButton label={`Edit ${t.title}`} onClick={() => setEditing(t.id)}><Pencil className="size-4" /></IconButton>
                    )}
                    <IconButton label={`Delete ${t.title}`} onClick={() => remove(t)}><Trash2 className="size-4" /></IconButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
