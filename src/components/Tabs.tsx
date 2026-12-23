"use client";

/** A row of tabs that all fit across a 390 px screen. */
export default function Tabs<T extends string>({ label, items, value, onChange }: { label: string; items: Record<T, string>; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full border-2 border-ink bg-white p-1">
      {(Object.entries(items) as [T, string][]).map(([key, text]) => (
        <button key={key} aria-pressed={value === key} className={`min-h-11 rounded-full px-1 text-sm font-bold ${value === key ? "bg-ink text-white" : ""}`} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}
