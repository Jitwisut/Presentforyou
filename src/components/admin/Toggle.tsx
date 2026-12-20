"use client";

export default function Toggle({ on, onChange, label, hint, disabled, busy }: { disabled: boolean; busy: boolean; on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="font-bold">{label}</div>
        {hint && <div className="text-sm text-ink-soft">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        disabled={disabled}
        aria-busy={busy}
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={`relative h-11 w-[68px] shrink-0 rounded-full border-2 border-ink transition-colors ${on ? "bg-mint-deep" : "bg-white"}`}
      >
        <span className={`absolute top-1/2 grid h-7 w-7 place-items-center -translate-y-1/2 rounded-full border-2 border-ink bg-white transition-all ${on ? "left-[34px]" : "left-1"}`}>{busy && <span className="spinner" aria-hidden />}</span>
        <span className="sr-only">{on ? "เปิด" : "ปิด"}</span>
      </button>
    </div>
  );
}
