"use client";
import { useCallback, useMemo, useState } from "react";
import { colors, shapes } from "@/lib/countdown";
import type { Burst } from "@/lib/fireworks";
import Stage from "./Stage";

/** Pick a firework and watch it go off. */
export default function FireworkPicker({ shape, color, scene, onShape, onColor }: {
  shape: number; color: number; scene: number; onShape: (i: number) => void; onColor: (i: number) => void;
}) {
  return (
    <div className="space-y-3">
      <FireworkPreview shape={shape} color={color} scene={scene} />
      <div role="group" aria-label="รูปแบบพลุ" className="flex flex-wrap gap-2">
        {shapes.map((name, i) => (
          <button key={name} type="button" className="chip min-h-11 text-sm" aria-pressed={shape === i} onClick={() => onShape(i)}>{name}</button>
        ))}
      </div>
      <div role="group" aria-label="สีพลุ" className="flex flex-wrap gap-2">
        {colors.map((c, i) => (
          <button key={c.name} type="button" aria-label={`สี${c.name}`} aria-pressed={color === i} onClick={() => onColor(i)}
            className={`size-11 rounded-full border-2 ${color === i ? "border-ink shadow-[2px_3px_0_var(--color-ink)]" : "border-ink/30"}`} style={{ background: c.main }} />
        ))}
      </div>
    </div>
  );
}

const LOOP = 4.6;

export function FireworkPreview({ shape, color, scene }: { shape: number; color: number; scene: number }) {
  // a new pick starts a new firework at once instead of joining the loop halfway
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-2 border-ink bg-[#0e1433]" role="img" aria-label={`พลุ${shapes[shape]} สี${colors[color].name}`}>
      <Loop key={`${shape}-${color}`} shape={shape} color={color} scene={scene} />
    </div>
  );
}

function Loop({ shape, color, scene }: { shape: number; color: number; scene: number }) {
  const [start] = useState(() => performance.now());
  const clock = useCallback(() => ((performance.now() - start) / 1000) % LOOP, [start]);
  const bursts = useMemo<Burst[]>(() => [{ at: 0.8, x: 0.5, y: 0.36, size: 0.42, shape, color, seed: 42 }], [shape, color]);
  return <Stage scene={scene} bursts={bursts} clock={clock} />;
}
