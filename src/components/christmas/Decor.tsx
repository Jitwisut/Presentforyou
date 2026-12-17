"use client";
import { useRef, useState } from "react";
import { colors, colorNames, ornaments, limit, fit, type Piece } from "@/lib/ornaments";
import Charm from "./Charm";

const defaults = [0, 3, 1, 2, 0, 1, 6, 8, 0, 9, 1, 4];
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
      : {
          kind,
          color: defaults[kind],
          x: round ? 35 + ((i * 31) % 36) : 34 + ((i * 31) % 46),
          y: round ? 17 + ((i * 13) % 49) : 36 + ((i * 17) % 47),
          size: round ? 16 : 12,
          turn: 0,
        };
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
export function Decals({ items, editor }: { items: Piece[]; editor?: Editor }) {
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const [moving, setMoving] = useState<Piece | null>(null);
  return (
    <div className="pointer-events-none absolute inset-0">
      {items.map((item, i) => {
        const selected = editor?.selected === i;
        const p = selected && moving ? moving : item;
        const style = {
          left: p.x + "%",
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
              setMoving(
                fit(
                  {
                    ...item,
                    x: item.x + ((e.clientX - start.x) * 100) / rect.width,
                    y: item.y + ((e.clientY - start.y) * 100) / rect.height,
                  },
                  editor.round,
                ),
              );
            }}
            onPointerUp={(e) => {
              if (drag.current?.id !== e.pointerId) return;
              if (moving) editor.update(i, moving);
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
export function Choices({
  label,
  names,
  value,
  change,
}: {
  label: string;
  names: string[];
  value: number;
  change: (value: number) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-sm font-bold">{label}</p>
      <div className="flex flex-wrap gap-1">
        {names.map((name, i) => (
          <button
            type="button"
            key={name}
            className="chip min-h-11 text-sm"
            aria-pressed={value === i}
            onClick={() => change(i)}
          >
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
          ย้อนกลับ
        </button>
      </div>
      <p className="text-sm">
        {e.round ? "แตะเพิ่ม แล้วลากจัดวางบนผิวลูกแก้ว" : "แตะเพิ่ม แล้วลากจัดวางรอบคำอวยพร"}
      </p>
      <div className="grid grid-cols-6 gap-1">
        {ornaments.map((name, i) => (
          <button
            type="button"
            key={name}
            className="grid min-h-11 place-items-center rounded-xl bg-[#233954] disabled:opacity-50"
            disabled={e.items.length >= limit}
            aria-label={"เพิ่ม" + name}
            title={name}
            onClick={() => e.add(i)}
          >
            <svg viewBox="-26 -26 52 52" className="w-full max-w-11">
              <Charm kind={i} color={colors[defaults[i]]} />
            </svg>
          </button>
        ))}
      </div>
      {p && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="min-h-11 rounded-xl border px-2 text-sm"
              aria-label="เลือกของตกแต่ง"
              value={e.selected}
              onChange={(ev) => e.select(Number(ev.target.value))}
            >
              {e.items.map((it, i) => (
                <option key={i} value={i}>
                  {i + 1} · {ornaments[it.kind]}
                </option>
              ))}
            </select>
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
