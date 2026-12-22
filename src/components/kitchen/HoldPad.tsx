"use client";

interface Props { held: boolean; open: boolean; idle: string; busy: string; onPress: () => void; onRelease: () => void }

/** A button that matters while it is held: finger, mouse, or Space/Enter. Letting go is reported however it happens. */
export default function HoldPad({ held, open, idle, busy, onPress, onRelease }: Props) {
  return (
    <button
      aria-disabled={!open} data-held={held}
      className={`btn mt-2 w-full touch-none py-7 text-xl [-webkit-touch-callout:none] ${held ? "translate-x-0.5 translate-y-0.5 bg-butter shadow-none" : "btn-primary"} ${open ? "" : "opacity-50"}`}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); onPress(); }}
      onPointerUp={onRelease} onPointerCancel={onRelease} onLostPointerCapture={onRelease} onBlur={onRelease}
      onKeyDown={(e) => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); if (!e.repeat) onPress(); }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") onRelease(); }}
      onContextMenu={(e) => e.preventDefault()}
    >{held ? busy : idle}</button>
  );
}
