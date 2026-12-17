import { Card } from "@/components/ui";

export function Stat({ label, value, progress }: { label: string; value: number | string; progress?: number }) {
  return (
    <Card className="p-4">
      <p className="text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
      {progress !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-ok transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
    </Card>
  );
}
