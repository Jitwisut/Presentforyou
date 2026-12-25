"use client";

import { useCenterActive } from "@/lib/useCenterActive";

/** The tool bar of a builder step. It scrolls sideways on phones, so the open tool is always brought into view. */
export default function ToolTabs<T extends string>({ label, items, value, onChange }: {
  label: string; items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void;
}) {
  const bar = useCenterActive<HTMLDivElement>('[aria-pressed="true"]', value);
  return (
    <div ref={bar} role="group" aria-label={label} className="scroll-tabs flex gap-1 overflow-x-auto">
      {items.map(([key, text]) => (
        <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}
          className={`grid min-w-14 shrink-0 grow place-items-center whitespace-nowrap rounded-xl px-2.5 text-sm font-bold ${value === key ? "bg-ink text-white" : "hover:bg-lilac"}`}>
          {text}
        </button>
      ))}
    </div>
  );
}
