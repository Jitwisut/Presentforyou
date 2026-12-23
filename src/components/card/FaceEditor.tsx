"use client";
// Editing canvas for one card face: drag to move, the round handle scales + rotates, or draw by hand.
import { useEffect, useRef } from "react";
import { FACE_ASPECT, POINT_LIMIT, STROKE_LIMIT, type CardDoc, type Face, type FaceKey, type Layer } from "@/lib/card";
import { trimFace } from "@/lib/cardCut";
import { drawExtras, preloadFace, preloadImages, renderFace, type LayerBox } from "@/lib/cardRender";

const EW = 600;
const EH = EW * FACE_ASPECT;
export const SIZE_RANGE: Record<Layer["t"], [number, number]> = { text: [3, 24], sticker: [4, 80], photo: [10, 90] };

type Gesture =
  | { kind: "drag"; dx: number; dy: number }
  | { kind: "scale"; d0: number; a0: number; size0: number; turn0: number }
  | { kind: "draw" };

export default function FaceEditor({ doc, side, face, onChange, checkpoint, selected, select, drawing, pen }: {
  doc: CardDoc;
  side: FaceKey;
  face: Face;
  onChange: (face: Face) => void;
  checkpoint: () => void;
  selected: number;
  select: (i: number) => void;
  drawing: boolean;
  pen: { color: string; width: number };
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const boxes = useRef<LayerBox[]>([]);
  const gesture = useRef<Gesture | null>(null);
  const latest = useRef(face);
  useEffect(() => {
    latest.current = face;
  }, [face]);

  const over = useRef<HTMLCanvasElement>(null), { cut, tie, pop } = doc, { c1 } = doc.faces.cover, extra = side === "cover" ? !!tie : !!pop;
  // the tie and the pop-up lie on their own sheet above the page: moving a sticker does not paint them again
  useEffect(() => {
    if (!extra) return;
    let live = true;
    void (async () => {
      const c = document.createElement("canvas"), ctx = c.getContext("2d")!;
      c.width = EW;
      c.height = EH;
      await drawExtras(ctx, { tie, pop, faces: { cover: { c1 } } }, side, EW);
      trimFace(ctx, EW, cut, side === "left");
      const shown = live && over.current?.getContext("2d");
      if (!shown) return;
      shown.clearRect(0, 0, EW, EH);
      shown.drawImage(c, 0, 0);
    })();
    return () => {
      live = false;
    };
  }, [extra, side, cut, tie, pop, c1]);

  useEffect(() => {
    let live = true;
    void (async () => {
      await Promise.all([preloadFace(face), preloadImages(face)]);
      const c = canvas.current;
      if (!live || !c) return;
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, EW, EH);
      boxes.current = renderFace(ctx, EW, face, drawing ? -1 : selected);
      trimFace(ctx, EW, cut, side === "left");
      const b = boxes.current[selected];
      if (!drawing && b) {
        const r = (b.turn * Math.PI) / 180, hx = b.w / 2 + 6, hy = b.h / 2 + 6;
        const x = b.cx + hx * Math.cos(r) - hy * Math.sin(r), y = b.cy + hx * Math.sin(r) + hy * Math.cos(r);
        ctx.fillStyle = "#9F86E8";
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, 7);
        ctx.fill();
        ctx.stroke();
      }
    })();
    return () => {
      live = false;
    };
  }, [face, selected, drawing, cut, side]);

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * EW, y: ((e.clientY - r.top) / r.height) * EH };
  };
  const replace = (i: number, patch: Partial<Layer>) =>
    onChange({ ...latest.current, layers: latest.current.layers.map((l, n) => (n === i ? { ...l, ...patch } : l)) });

  const down = (e: React.PointerEvent) => {
    const p = point(e);
    canvas.current!.setPointerCapture(e.pointerId);
    if (drawing) {
      const f = latest.current;
      const total = f.ink.reduce((n, s) => n + s.p.length / 2, 0);
      if (f.ink.length >= STROKE_LIMIT || total >= POINT_LIMIT) return;
      checkpoint();
      gesture.current = { kind: "draw" };
      onChange({ ...f, ink: [...f.ink, { c: pen.color, w: pen.width, p: [Math.round((p.x / EW) * 1000), Math.round((p.y / EW) * 1000)] }] });
      return;
    }
    const sel = boxes.current[selected];
    if (sel) {
      const r = (sel.turn * Math.PI) / 180, hx = sel.w / 2 + 6, hy = sel.h / 2 + 6;
      const x = sel.cx + hx * Math.cos(r) - hy * Math.sin(r), y = sel.cy + hx * Math.sin(r) + hy * Math.cos(r);
      if (Math.hypot(p.x - x, p.y - y) < 26) {
        const l = latest.current.layers[selected];
        checkpoint();
        gesture.current = { kind: "scale", d0: Math.hypot(p.x - sel.cx, p.y - sel.cy) || 1, a0: Math.atan2(p.y - sel.cy, p.x - sel.cx), size0: l.size, turn0: l.turn };
        return;
      }
    }
    for (let n = boxes.current.length - 1; n >= 0; n--) {
      const b = boxes.current[n], r = (-b.turn * Math.PI) / 180;
      const dx = p.x - b.cx, dy = p.y - b.cy;
      const lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r);
      if (Math.abs(lx) <= b.w / 2 + 12 && Math.abs(ly) <= b.h / 2 + 12) {
        select(n);
        checkpoint();
        gesture.current = { kind: "drag", dx: p.x - b.cx, dy: p.y - b.cy };
        return;
      }
    }
    select(-1);
  };

  const move = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const p = point(e);
    if (g.kind === "draw") {
      const f = latest.current, s = f.ink[f.ink.length - 1];
      if (!s) return;
      const x = Math.round((p.x / EW) * 1000), y = Math.round((p.y / EW) * 1000);
      const total = f.ink.reduce((n, st) => n + st.p.length / 2, 0);
      if (total >= POINT_LIMIT || Math.hypot(x - s.p[s.p.length - 2], y - s.p[s.p.length - 1]) < 4) return;
      onChange({ ...f, ink: [...f.ink.slice(0, -1), { ...s, p: [...s.p, x, y] }] });
    } else if (g.kind === "drag") {
      replace(selected, {
        x: Math.round(Math.min(100, Math.max(0, ((p.x - g.dx) / EW) * 100)) * 10) / 10,
        y: Math.round(Math.min(100, Math.max(0, ((p.y - g.dy) / EH) * 100)) * 10) / 10,
      });
    } else {
      const b = boxes.current[selected], l = latest.current.layers[selected];
      if (!b || !l) return;
      const [lo, hi] = SIZE_RANGE[l.t];
      const d = Math.hypot(p.x - b.cx, p.y - b.cy), a = Math.atan2(p.y - b.cy, p.x - b.cx);
      let turn = g.turn0 + ((a - g.a0) * 180) / Math.PI;
      turn = ((((turn + 180) % 360) + 360) % 360) - 180;
      replace(selected, { size: Math.round(Math.min(hi, Math.max(lo, (g.size0 * d) / g.d0)) * 10) / 10, turn: Math.round(turn) });
    }
  };

  return (
    <div className="relative">
    <canvas
      ref={canvas}
      width={EW}
      height={EH}
      aria-label={drawing ? "พื้นที่วาดลายมือบนการ์ด" : "หน้าการ์ด ลากเพื่อย้าย ลากจุดม่วงเพื่อย่อขยายและหมุน"}
      className={`block w-full touch-none ${cut ? "drop-shadow-[0_3px_5px_rgba(59,47,74,.4)]" : "rounded-2xl border-2 border-ink shadow-[4px_5px_0_var(--ink)]"} ${drawing ? "cursor-crosshair" : "cursor-move"}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => (gesture.current = null)}
      onPointerCancel={() => (gesture.current = null)}
    />
    {/* see-through, so what lies under it can still be found and moved */}
    {extra && <canvas ref={over} width={EW} height={EH} aria-hidden className={`pointer-events-none absolute inset-0 size-full opacity-70 ${cut ? "" : "rounded-2xl p-0.5"}`} />}
    </div>
  );
}
