import type { ReactNode } from "react";

export default function ActionChip({ busy, disabled, onClick, children }: {
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="chip relative min-h-11 whitespace-nowrap text-sm"
      disabled={disabled} aria-busy={busy} onClick={onClick}>
      <span className={busy ? "opacity-0" : undefined}>{children}</span>
      {busy && <span className="absolute inset-0 grid place-items-center" role="status">
        <span className="spinner" aria-hidden />
        <span className="sr-only">กำลังดำเนินการ…</span>
      </span>}
    </button>
  );
}
