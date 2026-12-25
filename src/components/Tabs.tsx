"use client";

import { useCenterActive } from "@/lib/useCenterActive";

/** A row of equal tabs. A longer label takes the room it needs, and the row scrolls only when the labels cannot all fit. */
export default function Tabs<T extends string>({ label, items, value, onChange }: { label: string; items: Record<T, string>; value: T; onChange: (v: T) => void }) {
  const row = useCenterActive<HTMLDivElement>('[aria-pressed="true"]', value);
  return (
    <div ref={row} role="group" aria-label={label} className="grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-1 overflow-x-auto rounded-full border-2 border-ink bg-white p-1 max-[22rem]:gap-0">
      {(Object.entries(items) as [T, string][]).map(([key, text]) => (
        <button key={key} aria-pressed={value === key} className={`min-h-11 rounded-full px-2 text-sm font-bold whitespace-nowrap max-[24rem]:px-1.5 max-[22rem]:px-1 ${value === key ? "bg-ink text-white" : ""}`} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}
