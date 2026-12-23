"use client";
import { useEffect, useRef } from "react";
import type { FilterId, FrameId, LightId, StripDoc, TrimId } from "@/lib/strip";
import { drawTrim, paintFrame, paintLight } from "@/lib/stripArt";
import { applyFilter, paintPaper } from "@/lib/stripRender";

type Kind = "film" | "light" | "pattern" | "edge" | "frame" | "trim";
const PX = 128;

/** A tiny holiday photo, so every film and light can be judged on the same sky, skin and leaves. */
let photo: HTMLCanvasElement | null = null;
function sampleShot() {
  if (photo) return photo;
  photo = document.createElement("canvas");
  photo.width = photo.height = PX;
  const x = photo.getContext("2d")!, sky = x.createLinearGradient(0, 0, 0, PX);
  sky.addColorStop(0, "#7FB8EE"); sky.addColorStop(0.7, "#FCE3CC");
  x.fillStyle = sky; x.fillRect(0, 0, PX, PX);
  const spot = (c: string, a: number, b: number, w: number, h = w) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, w, h, 0, 0, 7); x.fill(); };
  spot("#FFE9A6", 102, 24, 13); spot("#8CC98C", 20, 128, 60, 34); spot("#6FB58A", 112, 132, 54, 36);
  spot("#5B3A33", 64, 62, 29, 33); spot("#F06F8B", 64, 130, 38, 34); spot("#F9D3B8", 64, 68, 21, 25);
  spot("#3B2F4A", 56, 66, 2.6, 3.4); spot("#3B2F4A", 72, 66, 2.6, 3.4); spot("#F4A3A3", 50, 75, 5, 3); spot("#F4A3A3", 78, 75, 5, 3);
  x.strokeStyle = "#B5525F"; x.lineWidth = 2.4; x.lineCap = "round"; x.beginPath(); x.arc(64, 74, 7, 0.35, 2.8); x.stroke();
  return photo;
}

function paint(x: CanvasRenderingContext2D, kind: Kind, id: string | undefined, paper: StripDoc["paper"] | undefined, color: string) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, PX, PX);
  x.save();
  if (kind === "film" || kind === "light") {
    x.drawImage(sampleShot(), 0, 0);
    if (kind === "film") {
      const data = x.getImageData(0, 0, PX, PX);
      applyFilter(data, id as FilterId, 3);
      x.putImageData(data, 0, 0);
    } else if (id) paintLight(x, id as LightId, PX, PX, 5);
  } else if (paper) {
    // the same drawing as on the strip, seen from closer or further away
    const wide = id === "stars" || id === "confetti" ? (kind === "pattern" ? 430 : 620) : kind === "pattern" ? 230 : kind === "edge" ? 330 : 620, k = PX / wide;
    x.scale(k, k);
    if (kind === "frame") {
      const side = 250, z = PX / 330;
      x.setTransform(z, 0, 0, z, 0, 0);
      x.save(); paintPaper(x, { ...paper, edge: "plain", fade: undefined }, 330, 330); x.restore();
      x.translate(40, 40);
      x.drawImage(sampleShot(), 0, 0, side, side);
      if (id) paintFrame(x, id as FrameId, color, "rect", side, side);
    } else {
      x.save();
      paintPaper(x, { ...paper, fade: undefined, ...(kind === "pattern" ? { pattern: id as never, edge: "plain" as const } : kind === "edge" ? { edge: id as never } : { edge: "plain" as const }) }, wide, wide);
      x.restore();
      if (kind === "trim" && id) drawTrim(x, id as TrimId, wide, wide);
    }
  }
  x.restore();
}

function Sample({ kind, id, paper, color }: { kind: Kind; id?: string; paper?: StripDoc["paper"]; color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    paint(canvas.current!.getContext("2d", { willReadFrequently: kind === "film" })!, kind, id, paper, color);
  }, [kind, id, paper, color]);
  return <canvas ref={canvas} width={PX} height={PX} aria-hidden className={`aspect-square w-full ${kind === "edge" ? "drop-shadow-[0_1px_2px_rgba(59,47,74,.45)]" : "rounded-lg"}`} />;
}

/** Choices shown as real little pieces of the strip, four to a row on a phone. */
export default function Samples<T extends string>({ label, kind, items, value, paper, color = "#E5566F", none, onPick }: {
  label: string; kind: Kind; items: { id: T; th: string }[]; value: T | undefined; paper?: StripDoc["paper"]; color?: string;
} & ({ none: true; onPick: (id: T | undefined) => void } | { none?: false; onPick: (id: T) => void })) {
  const pick = onPick as (id: T | undefined) => void;
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-2">
      {[...(none ? [{ id: undefined, th: "ไม่ใส่" }] : []), ...items].map(({ id, th }) => (
        <button key={id ?? "none"} aria-pressed={value === id} className={`sticker-sm min-w-0 p-1 text-xs font-bold ${value === id ? "bg-ink text-white" : "bg-white hover:bg-butter"}`} onClick={() => pick(id)}>
          <Sample kind={kind} id={id} paper={paper} color={color} />
          <span className="mt-1 block pb-0.5">{th}</span>
        </button>
      ))}
    </div>
  );
}
