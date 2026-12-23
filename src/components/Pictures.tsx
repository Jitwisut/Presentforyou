"use client";
// Choices shown as real little drawings, made on this device by the same code as the thing itself.
import { useEffect, useRef, useState } from "react";

type Paint = (x: CanvasRenderingContext2D) => void;
const PX = 132;

/** A square sample drawn on the same 1024 × 1024 sheet as the real print. */
function Sample({ paint, deps }: { paint: Paint; deps: string }) {
  const ref = useRef<HTMLCanvasElement>(null), draw = useRef(paint);
  useEffect(() => { draw.current = paint; });
  useEffect(() => {
    const x = ref.current?.getContext("2d");
    if (!x) return;
    x.setTransform(PX / 1024, 0, 0, PX / 1024, 0, 0);
    x.clearRect(0, 0, 1024, 1024);
    x.save();
    draw.current(x);
    x.restore();
  }, [deps]);
  return <canvas ref={ref} width={PX} height={PX} aria-hidden="true" className="aspect-square w-full" />;
}

/** Picture buttons, four across. The first one is always the plain choice. */
export function Pictures<T extends string>({ items, plain, value, onPick, paint, deps }: {
  items: { id: T; th: string }[]; plain?: string; value: T | undefined; onPick: (v: T | undefined) => void; paint: (id: T | undefined, x: CanvasRenderingContext2D) => void; deps: string;
}) {
  const all: { id: T | undefined; th: string }[] = plain ? [{ id: undefined, th: plain }, ...items] : items;
  return (
    <div className="grid grid-cols-4 gap-2">
      {all.map(({ id, th }) => (
        <button key={id ?? ""} aria-pressed={value === id} onClick={() => onPick(id)} className={`overflow-hidden rounded-2xl border-2 border-ink text-xs font-bold ${value === id ? "bg-ink text-white" : "bg-white"}`}>
          <Sample paint={(x) => paint(id, x)} deps={`${id}|${deps}`} />
          <span className="block border-t-2 border-ink px-0.5 py-1.5 leading-4">{th}</span>
        </button>
      ))}
    </div>
  );
}

/** Drawn after the first paint, so a long page opens at once. */
export function Drawing({ make, className }: { make: () => string; className: string }) {
  const [src, set] = useState(""), draw = useRef(make);
  useEffect(() => {
    const id = requestAnimationFrame(() => set(draw.current()));
    return () => cancelAnimationFrame(id);
  }, []);
  // eslint-disable-next-line @next/next/no-img-element -- drawn on this device
  return src ? <img src={src} alt="" className={className} /> : <span className={className} />;
}
