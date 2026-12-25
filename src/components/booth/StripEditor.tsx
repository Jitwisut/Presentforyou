"use client";
// Interactive strip canvas: tap slots, drag/rotate/scale stickers, stamp, erase, pan photos.
import { useEffect, useMemo, useRef, useState } from "react";
import { LAYOUT_BY_ID, itemId, type StripDoc, type StripItem } from "@/lib/strip";
import { ensureDecoded, itemBox, renderStrip } from "@/lib/stripRender";
import { stickerDataUrl } from "@/lib/stickers";
import { loadMark, watchMark } from "@/lib/watermark";

export type Tool = { kind: "select" } | { kind: "stamp"; key: string; color: string } | { kind: "erase" };

interface Props {
  doc: StripDoc;
  /** live update (no history) */
  onLive: (d: StripDoc) => void;
  /** history checkpoint: call with the doc as it was before a gesture */
  onCheckpoint: (before: StripDoc) => void;
  /** discrete change with history */
  onCommit: (d: StripDoc) => void;
  selectedSlot: number | null;
  onSelectSlot: (i: number | null) => void;
  selectedItem: string | null;
  onSelectItem: (id: string | null) => void;
  tool: Tool;
}

const measure = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d")! : null;

export default function StripEditor({ doc, onLive, onCheckpoint, onCommit, selectedSlot, onSelectSlot, selectedItem, onSelectItem, tool }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  useEffect(() => watchMark(() => setTick((t) => t + 1)), []); // the logo on the strip comes and goes with the package
  const [box, setBox] = useState({ w: 0, h: 0 });
  const L = LAYOUT_BY_ID[doc.layout];

  // decode images then (re)render
  const srcs = useMemo(
    () => [...(doc.slots.map((s) => s.photo).filter(Boolean) as string[]), ...doc.items.filter((i) => i.kind === "sticker").map((i) => stickerDataUrl(i.key))],
    [doc.slots, doc.items],
  );
  useEffect(() => {
    let alive = true;
    void Promise.all([ensureDecoded(srcs), loadMark()]).then(() => alive && setTick((t) => t + 1));
    document.fonts?.ready.then(() => alive && setTick((t) => t + 1));
    return () => {
      alive = false;
    };
  }, [srcs]);
  useEffect(() => {
    if (canvas.current) renderStrip(canvas.current, doc, { scale: 1, highlightSlot: selectedSlot });
  });

  // track displayed size for the handle overlay
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toDoc = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * L.W, y: ((e.clientY - r.top) / r.height) * L.H };
  };

  const hitItem = (p: { x: number; y: number }): StripItem | null => {
    for (let i = doc.items.length - 1; i >= 0; i--) {
      const it = doc.items[i];
      const dx = p.x - it.x * L.W, dy = p.y - it.y * L.H;
      const c = Math.cos(-it.rot), s = Math.sin(-it.rot);
      const lx = (dx * c - dy * s) / it.scale, ly = (dx * s + dy * c) / it.scale;
      const b = itemBox(measure!, it);
      if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return it;
    }
    return null;
  };

  const hitSlot = (p: { x: number; y: number }) =>
    L.slots.findIndex((s) => {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2, a = (-(s.rot ?? 0) * Math.PI) / 180;
      const dx = p.x - cx, dy = p.y - cy;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) <= s.w / 2 && Math.abs(ly) <= s.h / 2;
    });

  const drag = useRef<
    | { mode: "item"; id: string; start: StripDoc; ox: number; oy: number; moved: boolean }
    | { mode: "pan"; slot: number; start: StripDoc; px: number; py: number; moved: boolean }
    | { mode: "handle"; id: string; start: StripDoc; a0: number; d0: number; rot0: number; s0: number }
    | null
  >(null);

  const onDown = (e: React.PointerEvent) => {
    const p = toDoc(e);
    if (tool.kind === "stamp") {
      onCommit({ ...doc, items: [...doc.items, { id: itemId(), kind: "stamp", key: tool.key, color: tool.color, x: p.x / L.W, y: p.y / L.H, rot: (Math.random() - 0.5) * 0.4, scale: 1 }] });
      return;
    }
    if (tool.kind === "erase") {
      const it = hitItem(p);
      if (it) onCommit({ ...doc, items: doc.items.filter((x) => x.id !== it.id) });
      return;
    }
    const it = hitItem(p);
    if (it) {
      onSelectItem(it.id);
      onSelectSlot(null);
      drag.current = { mode: "item", id: it.id, start: doc, ox: p.x - it.x * L.W, oy: p.y - it.y * L.H, moved: false };
      (e.target as Element).setPointerCapture(e.pointerId);
      return;
    }
    onSelectItem(null);
    const si = hitSlot(p);
    onSelectSlot(si >= 0 ? si : null);
    if (si >= 0 && doc.slots[si]?.photo) {
      drag.current = { mode: "pan", slot: si, start: doc, px: p.x, py: p.y, moved: false };
      (e.target as Element).setPointerCapture(e.pointerId);
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toDoc(e);
    if (d.mode === "item") {
      d.moved = true;
      onLive({ ...doc, items: doc.items.map((x) => (x.id === d.id ? { ...x, x: (p.x - d.ox) / L.W, y: (p.y - d.oy) / L.H } : x)) });
    } else if (d.mode === "pan") {
      const s = L.slots[d.slot];
      const st = d.start.slots[d.slot];
      d.moved = true;
      const panX = Math.max(-1, Math.min(1, st.panX + ((p.x - d.px) / s.w) * 2.2));
      const panY = Math.max(-1, Math.min(1, st.panY + ((p.y - d.py) / s.h) * 2.2));
      onLive({ ...doc, slots: doc.slots.map((x, i) => (i === d.slot ? { ...x, panX, panY } : x)) });
    } else if (d.mode === "handle") {
      const it = d.start.items.find((x) => x.id === d.id)!;
      const cx = it.x * L.W, cy = it.y * L.H;
      const a = Math.atan2(p.y - cy, p.x - cx), dist = Math.hypot(p.x - cx, p.y - cy);
      onLive({ ...doc, items: doc.items.map((x) => (x.id === d.id ? { ...x, rot: d.rot0 + (a - d.a0), scale: Math.max(0.3, Math.min(4, d.s0 * (dist / d.d0))) } : x)) });
    }
  };

  const onUp = () => {
    const d = drag.current;
    if (d && (d.mode === "handle" || d.moved)) onCheckpoint(d.start);
    drag.current = null;
  };

  const sel = doc.items.find((i) => i.id === selectedItem);
  const k = box.w / L.W; // display px per doc px
  const selBox = sel && measure ? itemBox(measure, sel) : null;

  return (
    <div ref={wrap} className="relative mx-auto w-fit select-none">
      <canvas
        ref={canvas}
        className={`block max-h-[64dvh] w-auto max-w-full touch-none drop-shadow-[0_12px_18px_rgba(59,47,74,0.25)] lg:max-h-[78dvh] ${tool.kind === "stamp" ? "cursor-crosshair" : tool.kind === "erase" ? "cursor-cell" : "cursor-pointer"}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      {sel && selBox && tool.kind === "select" && (
        <div
          className="pointer-events-none absolute border-2 border-dashed border-pink-deep"
          style={{
            left: sel.x * box.w,
            top: sel.y * box.h,
            width: selBox.w * sel.scale * k,
            height: selBox.h * sel.scale * k,
            transform: `translate(-50%, -50%) rotate(${sel.rot}rad)`,
          }}
        >
          <button
            className="pointer-events-auto absolute -left-3 -top-3 grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-white text-xs"
            aria-label="ลบ"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCommit({ ...doc, items: doc.items.filter((x) => x.id !== sel.id) });
              onSelectItem(null);
            }}
          >
            ✕
          </button>
          <span
            className="pointer-events-auto absolute -bottom-3.5 -right-3.5 grid h-7 w-7 cursor-grab touch-none place-items-center rounded-full border-2 border-ink bg-sky text-xs"
            aria-label="หมุนและย่อขยาย"
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.target as Element).setPointerCapture(e.pointerId);
              const p = toDoc(e);
              const cx = sel.x * L.W, cy = sel.y * L.H;
              drag.current = { mode: "handle", id: sel.id, start: doc, a0: Math.atan2(p.y - cy, p.x - cx), d0: Math.max(10, Math.hypot(p.x - cx, p.y - cy)), rot0: sel.rot, s0: sel.scale };
            }}
            onPointerMove={onMove}
            onPointerUp={onUp}
          >
            ⟳
          </span>
        </div>
      )}
    </div>
  );
}
