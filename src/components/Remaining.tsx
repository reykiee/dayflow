import { format, parseISO } from "date-fns";
import { remaining, type Tone } from "@/lib/remaining";
import { cn } from "@/lib/utils";

const tones: Record<Tone, string> = { overdue: "bg-danger/15 text-danger", soon: "bg-warn/15 text-warn", ok: "bg-surface-2 text-muted" };

export function Remaining({ due, time, now }: { due: string | null; time: string | null; now: Date }) {
  if (!due) return <span className="text-xs text-muted">No deadline</span>;
  const r = remaining(due, time, now);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-medium tabular-nums", tones[r.tone])}>{r.label}</span>
      <span className="text-xs text-muted">{format(parseISO(due), "EEE d MMM")}{time ? `, ${time}` : ""}</span>
    </span>
  );
}
