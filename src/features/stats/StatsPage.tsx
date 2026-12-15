import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui";
import { useData } from "@/stores/data";
import { useNow } from "@/lib/useNow";
import { buildStats } from "@/lib/stats";

const axis = { stroke: "var(--muted)", fontSize: 11, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }, cursor: { fill: "var(--surface-2)" } };
const trend = (a: number, b: number) => (a === b ? "same as last week" : `${a > b ? "up" : "down"} ${Math.abs(a - b)} vs last week`);

function ChartCard({ title, legend, children }: { title: string; legend?: boolean; children: ReactNode }) {
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {legend && (
          <p className="flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent" />Tasks done</span>
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-ok" />Habit check-ins</span>
          </p>
        )}
      </div>
      {children}
    </Card>
  );
}

export default function StatsPage() {
  const { tasks, habits, checkins } = useData();
  const s = buildStats(tasks, habits, checkins, useNow());
  const nums: [string, string | number][] = [["Completed tasks", s.completed], ["Active tasks", s.active], ["Task completion", `${s.taskRate}%`], ["Active habits", s.activeHabits], ["Habit completion", `${s.habitRate}%`]];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Statistics</h1>
        <p className="text-muted">Calculated from your own tasks and check-ins.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {nums.map(([label, value]) => (
          <Card key={label} className="p-4">
            <p className="text-2xl font-extrabold tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-muted">{label}</p>
          </Card>
        ))}
      </section>

      <Card className="space-y-2">
        <h2 className="font-semibold">Insights</h2>
        <ul className="space-y-2 text-sm text-muted">
          <li>This week you completed {s.thisWeek.tasks} task{s.thisWeek.tasks === 1 ? "" : "s"} ({trend(s.thisWeek.tasks, s.lastWeek.tasks)}) and checked in {s.thisWeek.habits} time{s.thisWeek.habits === 1 ? "" : "s"} ({trend(s.thisWeek.habits, s.lastWeek.habits)}).</li>
          <li>{s.best ? `Most consistent habit: ${s.best.habit.icon} ${s.best.habit.name}, ${s.best.month}% over the last 30 days${s.best.current ? ` with a ${s.best.current} streak` : ""}.` : "Add a habit to see which one you keep most consistently."}</li>
        </ul>
      </Card>

      <ChartCard title="This week" legend>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={s.week} margin={{ left: -24, right: 4, top: 8 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="label" {...axis} />
            <YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tip} />
            <Bar dataKey="tasks" name="Tasks done" fill="var(--accent)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="habits" name="Habit check-ins" fill="var(--ok)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Last 30 days" legend>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={s.month} margin={{ left: -24, right: 8, top: 8 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="label" interval={4} {...axis} />
            <YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tip} />
            <Line type="monotone" dataKey="tasks" name="Tasks done" stroke="var(--accent)" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="habits" name="Habit check-ins" stroke="var(--ok)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Habit consistency (last 30 days)">
        {s.per.length === 0 ? (
          <p className="text-sm text-muted">No habits yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(120, s.per.length * 40 + 24)}>
            <BarChart layout="vertical" data={s.per.map((p) => ({ name: `${p.habit.icon} ${p.habit.name}`, value: p.month }))} margin={{ left: 4, right: 16 }}>
              <CartesianGrid stroke="var(--line)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} unit="%" {...axis} />
              <YAxis type="category" dataKey="name" width={120} {...axis} />
              <Tooltip {...tip} formatter={(v) => `${v}%`} />
              <Bar dataKey="value" name="Consistency" fill="var(--ok)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>
    </div>
  );
}
