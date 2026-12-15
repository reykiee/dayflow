import { useEffect, useRef, useState } from "react";
import { eachDayOfInterval, endOfWeek, format, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "@/components/ui";
import { dayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

const levels = ["bg-surface-2", "bg-ok/25", "bg-ok/50", "bg-ok/75", "bg-ok"];
const plural = (n: number) => `${n} habit${n === 1 ? "" : "s"} completed`;

/** GitHub-style yearly activity: colour = share of your habits completed that day. Tap a day to open it in the day details. */
export function Heatmap({ counts, total, firstYear, selected, onSelect }: {
  counts: Record<string, number>;
  total: number;
  firstYear: number;
  selected: string;
  onSelect: (day: string) => void;
}) {
  const today = dayKey(new Date());
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(Number(selected.slice(0, 4)));
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setYear(Number(selected.slice(0, 4))); // follow the chosen date when it moves to another year
  }, [selected]);
  useEffect(() => {
    // Do not return the result: newer browsers give back a Promise, and React treats a returned value as the cleanup function.
    scroller.current?.scrollTo({ left: year === thisYear ? 99999 : 0 });
  }, [year, thisYear]);

  const days = eachDayOfInterval({ start: startOfWeek(new Date(year, 0, 1), { weekStartsOn: 1 }), end: endOfWeek(new Date(year, 11, 31), { weekStartsOn: 1 }) });
  const weeks = days.length / 7;
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(total, 1)) * 4)));
  const cols = { gridTemplateColumns: `repeat(${weeks}, 12px)` };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Activity</h2>
        <div className="flex items-center gap-1 text-sm font-medium tabular-nums">
          <IconButton label="Previous year" disabled={year <= firstYear} onClick={() => setYear(year - 1)}><ChevronLeft className="size-4" /></IconButton>
          {year}
          <IconButton label="Next year" disabled={year >= thisYear} onClick={() => setYear(year + 1)}><ChevronRight className="size-4" /></IconButton>
        </div>
      </div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <div className="inline-flex gap-2">
          <div className="grid grid-rows-7 gap-[3px] pt-[18px] text-[10px] text-muted">
            {["Mon", "", "Wed", "", "Fri", "", ""].map((l, i) => <span key={i} className="h-3 leading-3">{l}</span>)}
          </div>
          <div>
            <div className="mb-[3px] grid h-[15px] gap-[3px] text-[10px] text-muted" style={cols}>
              {Array.from({ length: weeks }, (_, c) => {
                const first = days.slice(c * 7, c * 7 + 7).find((d) => d.getDate() === 1 && d.getFullYear() === year);
                return <span key={c} className="whitespace-nowrap">{first ? format(first, "MMM") : ""}</span>;
              })}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={cols}>
              {days.map((d) => {
                const k = dayKey(d);
                if (d.getFullYear() !== year) return <span key={k} className="size-3" />;
                const n = counts[k] ?? 0;
                const future = k > today;
                return (
                  <button key={k} type="button" disabled={future} aria-pressed={selected === k} onClick={() => onSelect(k)}
                    title={`${format(d, "EEE, d MMM yyyy")}: ${plural(n)}`} aria-label={`${format(d, "d MMMM yyyy")}: ${plural(n)}`}
                    className={cn("size-3 rounded-[3px]", levels[level(n)], future && "opacity-40", selected === k && "outline-2 outline-offset-1 outline-fg")} />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
