import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui";

export function QuickAdd({ label, placeholder, onAdd }: { label: string; placeholder: string; onAdd: (value: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const v = value.trim();
        if (!v) return;
        onAdd(v);
        setValue("");
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={200}
        placeholder={placeholder}
        aria-label={label}
        className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-sm outline-none placeholder:text-muted focus-visible:border-accent"
      />
      <Button type="submit" size="icon" aria-label={label} disabled={!value.trim()}>
        <Plus className="size-4" />
      </Button>
    </form>
  );
}
