import { addDays, format, getISODay, parseISO } from "date-fns";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button, IconButton, field } from "@/components/ui";
import { useData } from "@/stores/data";
import { colorOf } from "@/lib/colors";
import { dayKey } from "@/lib/dates";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/utils";

const MIN = "2000-01-01";

/** Pick any past day to see which habits were checked in, and to check in or undo for that day. */
export function DayPanel({ day, onDay }: { day: string; onDay: (d: string) => void }) {
  const { habits, checkins, toggleCheckin, updateHabit } = useData();
  const today = dayKey(useNow());
  const date = parseISO(day);
  const isOn = (id: string) => !!checkins[id]?.includes(day);
  const done = habits.filter((h) => isOn(h.id)).length;
  const go = (d: string) => {
    if (d >= MIN && d <= today) onDay(d); // no future days, and nothing before the database's earliest date
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold">Day details</h2>
        <IconButton label="Previous day" disabled={day <= MIN} onClick={() => go(dayKey(addDays(date, -1)))}><ChevronLeft className="size-4" /></IconButton>
        <input className={field} type="date" min={MIN} max={today} value={day} onChange={(e) => go(e.target.value)} aria-label="Pick a date" />
        <IconButton label="Next day" disabled={day >= today} onClick={() => go(dayKey(addDays(date, 1)))}><ChevronRight className="size-4" /></IconButton>
        {day !== today && <Button variant="outline" className="h-8 px-3" onClick={() => onDay(today)}>Today</Button>}
      </div>
      <p className="text-sm text-muted">{format(date, "EEEE, d MMMM yyyy")}{habits.length > 0 && ` · ${done}/${habits.length} checked in`}</p>

      {habits.length === 0 ? (
        <p className="text-sm text-muted">No habits yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {habits.map((h) => {
            const on = isOn(h.id);
            const started = h.startDate <= day;
            const scheduled = h.targetDays.includes(getISODay(date));
            const status = on ? (scheduled ? "Checked in" : "Checked in (rest day)") : !started ? `Starts ${format(parseISO(h.startDate), "d MMM yyyy")}` : scheduled ? "Not checked in" : "Rest day";
            return (
              <li key={h.id} className="flex items-center gap-3 py-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl text-lg" style={{ background: `${colorOf(h.color)}26` }} aria-hidden>{h.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{h.name}</p>
                  <p className={cn("flex items-center gap-1 text-xs", on ? "text-ok" : "text-muted")}>{on && <Check className="size-3" />}{status}</p>
                </div>
                {on ? (
                  <Button variant="outline" className="h-8 px-3" aria-label={`Undo ${h.name}`} onClick={() => toggleCheckin(h.id, day)}>Undo</Button>
                ) : !started ? (
                  <Button variant="outline" className="h-8 px-3" aria-label={`Start ${h.name} from this day`} onClick={() => updateHabit(h.id, { startDate: day })}>Start from this day</Button>
                ) : scheduled ? (
                  <Button className="h-8 px-3" aria-label={`Check in ${h.name}`} onClick={() => toggleCheckin(h.id, day)}>Check in</Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
