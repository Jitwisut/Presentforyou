"use client";
import { useRef, useState } from "react";
import { spots } from "@/lib/christmas";
import { placePiece, colors, colorNames, ornaments, shelves, limit, fit, type Piece } from "@/lib/ornaments";
import { project } from "./orbit";
import Charm from "./Charm";

/** The colour each ornament starts with. */
const defaults = [
  0, 3, 1, 2, 0, 1, 6, 8, 0, 9, 1, 4, 0, 2, 5, 5, 0, 3, 8, 1, 0, 8, 3, 5, 9, 9, 6, 7, 4, 9,
  12, 3, 13, 0, 13, 0, 3, 3, 0, 5, 0, 7, 9, 0, 13, 0, 14, 4, 12, 0, 9, 9, 12, 6, 2, 6, 6, 0, 4, 6,
  1, 1, 2, 1, 3, 0, 6, 6, 1, 0,
];
export function useDecor(items: Piece[], save: (items: Piece[]) => void, round: boolean) {
  const [selected, select] = useState(-1);
  const [history, setHistory] = useState<Piece[][]>([]);
  const current = items[selected];
  // One undo step per slider gesture, regardless of the number of input events.
  const sliding = useRef(false);
  function commit(next: Piece[], i: number, continuous = false) {
    if (!continuous || !sliding.current) setHistory((h) => [...h.slice(-19), items]);
    sliding.current = continuous;
    save(next);
    select(i);
  }
  function update(index: number, patch: Partial<Piece>, continuous = false) {
    commit(
      items.map((p, i) => (i === index ? fit({ ...p, ...patch }, round) : p)),
      index,
      continuous,
    );
  }
  function add(kind: number, copy?: Piece) {
    if (items.length >= limit) return;
    const i = items.length;
    const p = copy
      ? { ...copy, x: copy.x > 50 ? copy.x - 10 : copy.x + 10 }
      : placePiece(kind, defaults[kind], items, round, spots);
    commit([...items, fit(p, round)], i);
  }
  function undo() {
    if (history.length) {
      save(history[history.length - 1]);
      setHistory(history.slice(0, -1));
      select(-1);
    }
  }
  function reset() {
    select(-1);
    setHistory([]);
  }
  return {
    round,
    items,
    selected,
    current,
    select,
    update,
    add,
    undo,
    reset,
    endSlide: () => {
      sliding.current = false;
    },
    canUndo: !!history.length,
    remove: () =>
      commit(
        items.filter((_, i) => i !== selected),
        -1,
      ),
  };
}
export type Editor = ReturnType<typeof useDecor>;
export function Decals({ items, editor, angle = 0 }: { angle?: number; items: Piece[]; editor?: Editor }) {
  const drag = useRef<{ x: number; y: number; id: number; latest?: Piece } | null>(null);
  const [moving, setMoving] = useState<Piece | null>(null);
  return (
    <div className="pointer-events-none absolute inset-0">
      {items.map((item, i) => {
        const selected = editor?.selected === i;
        const p = selected && moving ? moving : item;
        const pos = angle ? project(p.x * 3.6, p.y * 4.1, angle) : { x: p.x * 3.6, visible: true };
        if (!pos.visible) return null;
        const style = {
          zIndex: selected ? 1 : undefined,
          left: pos.x / 3.6 + "%",
          top: p.y + "%",
          width: p.size + "%",
          transform: "translate(-50%,-50%) rotate(" + p.turn + "deg)",
        };
        const art = (
          <svg
            viewBox="-24 -24 48 48"
            aria-hidden="true"
            className="pointer-events-none w-full drop-shadow-sm"
          >
            <Charm kind={p.kind} color={colors[p.color]} />
          </svg>
        );
        if (!editor)
          return (
            <div key={i} className="absolute" style={style}>
              {art}
            </div>
          );
        return (
          <button
            key={i}
            type="button"
            aria-label={ornaments[p.kind] + " ตกแต่ง " + (i + 1)}
            aria-pressed={selected}
            style={style}
            className={
              "absolute pointer-events-auto touch-none cursor-move rounded-full before:absolute before:inset-1/2 before:size-10 before:-translate-1/2 " +
              (selected ? "outline-2 outline-dashed outline-white" : "")
            }
            onClick={() => editor.select(i)}
            onKeyDown={(e) => {
              if (!e.key.startsWith("Arrow")) return;
              e.preventDefault();
              editor.update(i, {
                x: p.x + Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"),
                y: p.y + Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"),
              });
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              e.stopPropagation();
              editor.select(i);
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
            }}
            onPointerMove={(e) => {
              const start = drag.current;
              if (!start || start.id !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId))
                return;
              const rect = e.currentTarget.parentElement!.getBoundingClientRect();
              start.latest = fit(
                {
                  ...item,
                  x: item.x + ((e.clientX - start.x) * 100) / rect.width,
                  y: item.y + ((e.clientY - start.y) * 100) / rect.height,
                },
                editor.round,
              );
              setMoving(start.latest);
            }}
            onPointerUp={(e) => {
              if (drag.current?.id !== e.pointerId) return;
              if (drag.current.latest) editor.update(i, drag.current.latest);
              setMoving(null);
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
              setMoving(null);
            }}
          >
            {art}
          </button>
        );
      })}
    </div>
  );
}
/** A second row of tabs for the parts of a long pane. */
export function Parts<T extends string>({ label, items, value, change }: { label: string; items: Record<T, string>; value: T; change: (key: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-1">
      {(Object.entries(items) as [T, string][]).map(([key, name]) => (
        <button type="button" key={key} className="chip min-h-11 !px-0 text-xs" aria-pressed={value === key} onClick={() => change(key)}>
          {name}
        </button>
      ))}
    </div>
  );
}
/** A swatch showing every colour of a light string. */
export const stripes = (hues: string[]) => `linear-gradient(90deg, ${hues.map((hue, i) => `${hue} ${(i / hues.length) * 100}% ${((i + 1) / hues.length) * 100}%`).join(", ")})`;
export function Choices({
  label,
  names,
  swatches,
  value,
  change,
}: {
  label: string;
  names: string[];
  /** a CSS background for each choice, shown as a dot before its name */
  swatches?: string[];
  value: number;
  change: (value: number) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-sm font-bold">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1">
        {names.map((name, i) => (
          <button
            type="button"
            key={name}
            className="chip inline-flex min-h-11 items-center gap-1.5 !px-3 text-sm"
            aria-pressed={value === i}
            onClick={() => change(i)}
          >
            {swatches && <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-black/15" style={{ background: swatches[i] }} />}
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Swatches({ value, change }: { value: number; change: (i: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {colors.map((hex, i) => (
        <button
          type="button"
          key={hex}
          className="grid size-11 place-items-center rounded-full"
          aria-label={colorNames[i]}
          aria-pressed={value === i}
          onClick={() => change(i)}
        >
          <span
            className={
              "size-8 rounded-full border border-black/20 " +
              (value === i ? "ring-2 ring-ink ring-offset-2" : "")
            }
            style={{ background: hex }}
          />
        </button>
      ))}
    </div>
  );
}
export function Tray({ editor: e }: { editor: Editor }) {
  const p = e.current;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <b>
          ของตกแต่ง {e.items.length}/{limit}
        </b>
        <button type="button" className="chip disabled:opacity-40" disabled={!e.canUndo} onClick={e.undo}>
          ย้อน
        </button>
      </div>
      <p className="text-sm">
        {e.round ? "แตะเพิ่ม แล้วลากจัดวางบนผิวลูกแก้ว" : "แตะเพิ่ม แล้วลากจัดวางรอบคำอวยพร"}
      </p>
      <Catalog choose={e.add} disabled={e.items.length >= limit} />
      {e.items.length > 0 && (
        <select
          className="w-full min-h-11 rounded-xl border px-2 text-sm"
          aria-label="เลือกของตกแต่ง"
          value={e.selected}
          onChange={(ev) => e.select(Number(ev.target.value))}
        >
          <option value={-1}>เลือกชิ้นที่วางไว้</option>
          {e.items.map((item, i) => (
            <option key={i} value={i}>
              {i + 1} · {ornaments[item.kind]}
            </option>
          ))}
        </select>
      )}
      {p && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="chip text-sm"
              disabled={e.items.length >= limit}
              onClick={() => e.add(p.kind, p)}
            >
              ทำสำเนา
            </button>
            <button type="button" className="chip text-sm" onClick={e.remove}>
              ลบชิ้นนี้
            </button>
          </div>
          <Swatches value={p.color} change={(color) => e.update(e.selected, { color })} />
          {(["size", "turn"] as const).map((k) => (
            <label key={k} className="flex items-center gap-3 text-sm">
              {k === "size" ? "ขนาด" : "หมุน"}
              <input
                className="h-9 min-w-0 flex-1 accent-rose-700"
                type="range"
                min={k === "size" ? 7 : -180}
                max={k === "size" ? 22 : 180}
                step={k === "size" ? 1 : 5}
                value={p[k]}
                onPointerUp={e.endSlide}
                onPointerCancel={e.endSlide}
                onBlur={e.endSlide}
                onKeyUp={e.endSlide}
                onChange={(ev) => e.update(e.selected, { [k]: Number(ev.target.value) }, true)}
              />
              {p[k]}
              {k === "size" ? "%" : "°"}
            </label>
          ))}
        </>
      )}
    </div>
  );
}

export function Catalog({
  choose,
  value,
  disabled,
}: {
  choose: (kind: number) => void;
  value?: number;
  disabled?: boolean;
}) {
  const [page, setPage] = useState(Math.floor((value ?? 0) / 10));
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-1" role="group" aria-label="หมวดของตกแต่ง">
        {shelves.map((title, i) => (
          <button
            type="button"
            key={title}
            aria-pressed={page === i}
            className="chip min-h-11 text-xs !px-1"
            onClick={() => setPage(i)}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-5 gap-1">
        {ornaments.map(
          (name, i) =>
            i >= page * 10 &&
            i < (page + 1) * 10 && (
              <button
                type="button"
                key={name}
                className="grid min-h-11 place-items-center rounded-xl bg-[#233954] aria-pressed:ring-2 aria-pressed:ring-rose-600 disabled:opacity-50"
                disabled={disabled}
                aria-label={(value === undefined ? "เพิ่ม" : "เลือก") + name}
                title={name}
                aria-pressed={value === i}
                onClick={() => choose(i)}
              >
                <svg viewBox="-26 -26 52 52" className="w-full max-w-12">
                  <Charm kind={i} color={colors[defaults[i]]} />
                </svg>
              </button>
            ),
        )}
      </div>
    </div>
  );
}
