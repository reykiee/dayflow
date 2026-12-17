import { eachDayOfInterval, endOfWeek, format, getISODay, startOfWeek } from "date-fns";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button, Card } from "@/components/ui";
import { QuickAdd } from "@/components/QuickAdd";
import { useData } from "@/stores/data";
import { Remaining } from "@/components/Remaining";
import { todayTasks } from "@/lib/todayTasks";
import { useNow } from "@/lib/useNow";
import { dayKey, greeting, motto } from "@/lib/dates";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { tasks, habits, checkins, addTask, completeTask, undoTask, addHabit, toggleCheckin } = useData();
  const now = useNow();
  const today = dayKey(now);

  const { list: todays, active } = todayTasks(tasks, now);

  const dueHabits = habits.filter((h) => h.targetDays.includes(getISODay(now)) && h.startDate <= today);
  const habitsDone = dueHabits.filter((h) => checkins[h.id]?.includes(today)).length;

  const week = eachDayOfInterval({ start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }).map((d) => {
    const k = dayKey(d);
    return {
      k,
      label: format(d, "EEEEE"),
      isToday: k === today,
      tasks: tasks.filter((t) => t.completedAt && dayKey(new Date(t.completedAt)) === k).length,
      habits: habits.filter((h) => checkins[h.id]?.includes(k)).length,
    };
  });
  const max = Math.max(1, ...week.flatMap((d) => [d.tasks, d.habits]));

  const finish = (id: string, title: string) => {
    completeTask(id);
    toast(`Done: ${title}`, { action: { label: "Undo", onClick: () => undoTask(id) } });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm text-muted">{format(now, "EEEE, d MMMM yyyy")}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{greeting(now)}</h1>
        <p className="text-muted">{motto(now)}</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-semibold">Today's tasks</h2>
          <QuickAdd label="Add task" placeholder="Add a task for today" onAdd={(title) => addTask({ title })} />
          {active.length === 0 ? (
            <p className="text-sm text-muted">{todays.length ? "All done for today. Nice work." : "Nothing planned yet. Add your first task above."}</p>
          ) : (
            <ul className="space-y-1">
              {active.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => finish(t.id, t.title)}
                    aria-label={`Mark "${t.title}" as done`}
                    className="grid size-7 shrink-0 place-items-center rounded-full border border-line text-transparent transition-colors hover:border-ok hover:text-ok focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Check className="size-4" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm">{t.title}</p>
                    <Remaining due={t.dueDate} time={t.dueTime} now={now} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Today's habits</h2>
            <span className="text-sm tabular-nums text-muted">
              {habitsDone}/{dueHabits.length}
            </span>
          </div>
          <QuickAdd label="Add habit" placeholder="Add a daily habit" onAdd={(name) => addHabit({ name })} />
          {dueHabits.length === 0 ? (
            <p className="text-sm text-muted">No habits scheduled today. Add one above.</p>
          ) : (
            <ul className="space-y-1">
              {dueHabits.map((h) => {
                const on = !!checkins[h.id]?.includes(today);
                return (
                  <li key={h.id} className="flex items-center gap-3 py-1.5">
                    <span aria-hidden>{h.icon}</span>
                    <span className={cn("min-w-0 flex-1 truncate text-sm", on && "text-muted line-through")}>{h.name}</span>
                    <Button variant={on ? "outline" : "primary"} className="h-8 px-3" aria-pressed={on} onClick={() => toggleCheckin(h.id, today)}>
                      {on ? "Undo" : "Check in"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">This week</h2>
          <p className="flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-full bg-accent" />
              Tasks done
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-full bg-ok" />
              Habit check-ins
            </span>
          </p>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {week.map((d) => (
            <div key={d.k} className="flex flex-col items-center gap-2">
              <div className="flex h-24 w-full items-end justify-center gap-1">
                <div className="w-2.5 rounded-full bg-accent" title={`${d.tasks} tasks`} style={{ height: `${Math.max(6, (d.tasks / max) * 100)}%`, opacity: d.tasks ? 1 : 0.25 }} />
                <div className="w-2.5 rounded-full bg-ok" title={`${d.habits} check-ins`} style={{ height: `${Math.max(6, (d.habits / max) * 100)}%`, opacity: d.habits ? 1 : 0.25 }} />
              </div>
              <span className={cn("text-xs", d.isToday ? "font-bold text-fg" : "text-muted")}>{d.label}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
