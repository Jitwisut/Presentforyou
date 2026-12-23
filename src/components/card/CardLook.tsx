"use client";
// The larger choices for a card, shown as small true samples. Fetched when one of these tabs is first opened.
import { useEffect, useRef, useState } from "react";
import {
  BG_PRESETS, CUTS, EMOJIS, INKS, PATTERNS, PHOTO_CUTS, POP_LIMIT, SHAPES, SHAPE_TH, STICKER_COLORS,
  type CardDoc, type CutId, type Face, type InkId, type Layer,
} from "@/lib/card";
import { DOODLES, drawDoodle, type DoodleId } from "@/lib/doodles";
import { ASK_BGS, PAGE_FRAMES, PROP_BY_ID, PROP_SHELVES, SHELF_PROPS, SKINS, TIES, type PropId, type PropShelf } from "@/lib/ask";
import { FRAMES } from "@/lib/strip";
import { outline, paintFrame, trace } from "@/lib/stripArt";
import { cardOutline } from "@/lib/cardCut";
import { colorName } from "@/lib/colorName";
import { drawShape, renderFace } from "@/lib/cardRender";
import { Field, PropPicker, StagePicker } from "../ask/AskLook";
import { cutThumb } from "../ask/thumbs";
import { Parts } from "../christmas/Decor";
import { Drawing, Pictures } from "../Pictures";
import SceneField from "../SceneField";
import { drawTie } from "./cardArt";
import { TIE_Y } from "./tie";

type Change = (patch: Partial<CardDoc>) => void;

function Swatches({ colors, value, onPick, label, none }: { colors: string[]; value?: string; onPick: (c: string | undefined) => void; label: string; none?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label={label}>
      {none && <button className="chip min-h-11 text-sm" aria-pressed={!value} onClick={() => onPick(undefined)}>{none}</button>}
      {colors.map((c) => <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={value?.toLowerCase() === c.toLowerCase()} className="swatch" style={{ background: c }} onClick={() => onPick(c)} />)}
    </div>
  );
}

/* ------------------------------------------------------------------ stickers */

const STICKER_TABS = { cut: "กระดาษตัด", stamp: "ตัวปั๊มสี", shape: "ลายเส้น", emoji: "อีโมจิ" };
export function Stickers({ add }: { add: (kind: string, color: string, size: number) => void }) {
  const [set, setSet] = useState<keyof typeof STICKER_TABS>("cut"), [shelf, setShelf] = useState<PropShelf>("love"), [color, setColor] = useState(STICKER_COLORS[0]);
  const box = "grid min-h-14 place-items-center rounded-xl border-2 border-[rgba(59,47,74,.18)] bg-white p-1 text-xs font-semibold leading-4";
  return (
    <div className="space-y-3">
      <Parts label="ชนิดสติกเกอร์" items={STICKER_TABS} value={set} change={setSet} />
      {set === "cut" && <>
        <Parts label="หมวดกระดาษตัด" items={PROP_SHELVES} value={shelf} change={setShelf} />
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {SHELF_PROPS[shelf].map((id: PropId) => <button key={id} className={box} onClick={() => add(`p:${id}`, "#FFFFFF", 32)}><Drawing make={() => cutThumb(id)} className="mx-auto block aspect-square w-full max-w-16" />{PROP_BY_ID[id].th}</button>)}
        </div>
      </>}
      {(set === "stamp" || set === "shape") && <Swatches label="สีสติกเกอร์" colors={STICKER_COLORS} value={color} onPick={(c) => c && setColor(c)} />}
      {set === "stamp" && (
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
          {(Object.keys(DOODLES) as DoodleId[]).filter((id) => id !== "check").map((id) => (
            <button key={id} aria-label={`ตัวปั๊ม ${id}`} className={`${box} !min-h-11 ${color === "#FFFFFF" ? "!bg-lilac" : ""}`} onClick={() => add(`d:${id}`, color, 18)}><Mini deps={color} paint={(x) => drawDoodle(x, id, 32, 32, 52, 0, color)} /></button>
          ))}
        </div>
      )}
      {set === "shape" && (
        <div className="grid grid-cols-5 gap-1.5">
          {SHAPES.map((id) => <button key={id} className={box} onClick={() => add(id, color, 20)}><Mini deps={color} paint={(x) => { x.translate(32, 32); drawShape(x, id, 25, color); }} />{SHAPE_TH[id]}</button>)}
        </div>
      )}
      {set === "emoji" && (
        <div className="flex flex-wrap gap-1">
          {EMOJIS.map((e) => <button key={e} className="size-11 rounded-xl border-2 border-ink bg-paper text-2xl" aria-label={`สติกเกอร์ ${e}`} onClick={() => add("e:" + e, "#FFFFFF", 18)}>{e}</button>)}
        </div>
      )}
    </div>
  );
}

function Mini({ paint, deps }: { paint: (x: CanvasRenderingContext2D) => void; deps: string }) {
  const ref = useRef<HTMLCanvasElement>(null), draw = useRef(paint);
  useEffect(() => { draw.current = paint; });
  useEffect(() => {
    const x = ref.current!.getContext("2d")!;
    x.setTransform(1.5, 0, 0, 1.5, 0, 0);
    x.clearRect(0, 0, 64, 64);
    draw.current(x);
  }, [deps]);
  return <canvas ref={ref} width={96} height={96} aria-hidden className="mx-auto block w-full max-w-10" />;
}

/* ------------------------------------------------------------------ lettering and photos */

const list = <T extends string>(names: Record<T, string>) => (Object.entries(names) as [T, string][]).map(([id, th]) => ({ id, th }));

export function Inks({ layer, onPick }: { layer: Layer; onPick: (ink: InkId | undefined) => void }) {
  return (
    <Field label="ลูกเล่นตัวอักษร">
      <Pictures items={list(INKS)} plain="เรียบ" value={layer.ink} onPick={onPick} deps={`${layer.color}${layer.font}`} paint={(ink, x) => {
        x.fillStyle = "#EADFF0"; x.fillRect(0, 0, 1024, 1024);
        x.save(); x.scale(1024 / 300, 1024 / 300); x.beginPath(); x.rect(0, 0, 300, 300); x.clip(); x.translate(0, -50);
        renderFace(x, 300, { c1: "#F3E9F6", c2: "#D9C8E8", pattern: 0, ink: [], layers: [{ ...layer, text: "รัก", x: 50, y: 50, size: 34, w: 96, turn: 0, ink }] });
        x.restore();
      }} />
    </Field>
  );
}

export function PhotoLook({ layer, tint, edit }: { layer: Layer; tint?: string; edit: (patch: Partial<Layer>) => void }) {
  const [part, setPart] = useState<"cut" | "rim">("cut");
  const scene = (x: CanvasRenderingContext2D) => { x.fillStyle = "#9CCBF0"; x.fillRect(0, 0, 1024, 1024); x.fillStyle = "#FFE08A"; x.beginPath(); x.arc(700, 280, 110, 0, 7); x.fill(); x.fillStyle = "#8FD3A5"; x.beginPath(); x.ellipse(380, 960, 700, 380, 0, 0, 7); x.fill(); };
  return (
    <div className="space-y-2">
      <Parts label="แต่งรูป" items={{ cut: "ทรงรูป", rim: "กรอบรูป" }} value={part} change={setPart} />
      {part === "cut" ? <Pictures items={list(PHOTO_CUTS)} plain="โพลารอยด์" value={layer.cut} onPick={(cut) => edit({ cut })} deps="" paint={(cut, x) => {
        x.fillStyle = "#F6EFF8"; x.fillRect(0, 0, 1024, 1024);
        x.translate(130, 130); x.scale(0.746, 0.746);
        if (!cut) { x.fillStyle = "#FFFFFF"; x.fillRect(-70, -70, 1164, 1290); }
        x.save(); x.beginPath(); trace(x, outline(cut ?? "rect", 1024, 1024)); x.clip(); scene(x); x.restore();
      }} /> : <Pictures items={FRAMES} plain="ไม่มีกรอบ" value={layer.rim} onPick={(rim) => edit({ rim })} deps={`${layer.cut}${tint}`} paint={(rim, x) => {
        x.fillStyle = "#F6EFF8"; x.fillRect(0, 0, 1024, 1024);
        x.translate(150, 150); x.scale(2.42, 2.42);
        const cut = layer.cut ?? "rect";
        x.save(); x.beginPath(); trace(x, outline(cut, 300, 300)); x.clip(); x.scale(300 / 1024, 300 / 1024); scene(x); x.restore();
        if (rim) paintFrame(x, rim, tint ?? "#F48FB1", cut, 300, 300);
      }} />}
    </div>
  );
}

/* ------------------------------------------------------------------ one page */

const PAGE_PARTS = { color: "สี", pattern: "ลาย", art: "ฉาก", frame: "กรอบ", skin: "เนื้อกระดาษ" };
const TINTS = ["#E9B65A", "#F48FB1", "#E5566F", "#9F86E8", "#6FA8F5", "#7FC8A9", "#FFE08F", "#3B2F4A"];
export function PageLook({ face, set, everywhere }: { face: Face; set: (face: Face) => void; everywhere: () => void }) {
  const [part, setPart] = useState<keyof typeof PAGE_PARTS>("color");
  const bare: Face = { c1: face.c1, c2: face.c2, pattern: 0, layers: [], ink: [], ...(face.tint && { tint: face.tint }) }, hues = `${face.c1}${face.c2}${face.tint}`;
  // the top of the real page, seen from closer or further away
  const page = (x: CanvasRenderingContext2D, look: Partial<Face>, wide: number) => { const k = 1024 / wide; x.save(); x.scale(k, k); x.beginPath(); x.rect(0, 0, wide, wide); x.clip(); renderFace(x, wide, { ...bare, ...look }); x.restore(); };
  return (
    <div className="space-y-3">
      <Parts label="แต่งหน้านี้" items={PAGE_PARTS} value={part} change={setPart} />
      {part === "color" && (
        <div className="flex flex-wrap gap-2">
          {BG_PRESETS.map(([a, b]) => <button key={a + b} aria-label={`พื้นหลัง ${colorName(a)}`} aria-pressed={face.c1 === a && face.c2 === b} className="size-11 rounded-xl border-2 border-ink aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-lilac-deep" style={{ background: `linear-gradient(135deg,${a},${b})` }} onClick={() => set({ ...face, c1: a, c2: b })} />)}
        </div>
      )}
      {part === "pattern" && <Pictures items={PATTERNS.map((th, i) => ({ id: String(i), th }))} value={String(face.pattern)} onPick={(id) => set({ ...face, pattern: Number(id) })} deps={hues} paint={(id, x) => page(x, { pattern: Number(id) }, 260)} />}
      {part === "art" && <StagePicker label="ภาพฉากด้านล่างของหน้า" value={face.art} onChange={(art) => set({ ...face, art: art === "none" ? undefined : art })} />}
      {part === "frame" && <Pictures items={PAGE_FRAMES.filter((f) => f.id !== "clean")} plain="ไม่มีกรอบ" value={face.frame} onPick={(frame) => set({ ...face, frame: frame === "clean" ? undefined : frame })} deps={hues} paint={(id, x) => page(x, { frame: id === "clean" ? undefined : id }, 420)} />}
      {part === "skin" && <Pictures items={SKINS} plain="เรียบ" value={face.skin} onPick={(skin) => set({ ...face, skin })} deps={hues} paint={(skin, x) => page(x, { skin }, 420)} />}
      {(part === "pattern" || part === "frame") && <Field label="สีลายและกรอบ"><Swatches label="สีลายและกรอบ" none="สีเดิม" colors={TINTS} value={face.tint} onPick={(tint) => set({ ...face, tint })} /></Field>}
      <button className="btn btn-ghost w-full text-sm" onClick={everywhere}>ใช้พื้นหลังนี้ทุกหน้า</button>
    </div>
  );
}

/* ------------------------------------------------------------------ the whole card */

const CARD_PARTS = { cut: "ทรงขอบ", tie: "คาดปก", pop: "ป๊อปอัพ", air: "บรรยากาศ" };
export function WholeCard({ doc, set }: { doc: CardDoc; set: Change }) {
  const [part, setPart] = useState<keyof typeof CARD_PARTS>("cut");
  const { c1, c2 } = doc.faces.cover, pop = doc.pop ?? { items: [] };
  const setPop = (next: typeof pop) => set({ pop: next.stage || next.items.length ? next : undefined });
  const paint = (x: CanvasRenderingContext2D) => { const g = x.createLinearGradient(0, 0, 1024, 1024); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; };
  return (
    <div className="space-y-3">
      <Parts label="แต่งทั้งใบ" items={CARD_PARTS} value={part} change={setPart} />
      {part === "cut" && <Pictures items={list(CUTS)} plain="ตรง" value={doc.cut} onPick={(cut: CutId | undefined) => set({ cut })} deps={c1 + c2} paint={(cut, x) => {
        x.fillStyle = "#F6EFF8"; x.fillRect(0, 0, 1024, 1024);
        x.translate(180, 70); x.scale(664, 664); x.beginPath(); cardOutline(cut, false).forEach(([a, b]) => x.lineTo(a, b)); x.closePath();
        x.save(); x.setTransform(x.getTransform()); x.shadowColor = "rgba(59,47,74,.35)"; x.shadowBlur = 4; paint(x); x.fillStyle = c2; x.fill(); x.restore();
        x.strokeStyle = "rgba(59,47,74,.35)"; x.lineWidth = 0.012; x.stroke();
      }} />}
      {part === "tie" && <Pictures items={TIES} plain="ไม่คาด" value={doc.tie} onPick={(tie) => set({ tie })} deps={c1 + c2} paint={(id, x) => {
        paint(x); x.fillRect(0, 0, 1024, 1024);
        if (!id) return;
        const wide = id === "washi" ? 1400 : 1300;
        x.translate(id === "bow" || id === "belt" ? -wide * 0.36 : id === "washi" ? 0 : (1024 - wide) / 2, id === "washi" ? 0 : 512 - TIE_Y * wide);
        drawTie(x, id, wide, c1);
      }} />}
      {part === "pop" && <>
        <p className="text-sm text-ink-soft">กระดาษที่ตั้งขึ้นตรงกลางเมื่อเปิดการ์ด กด “ดูแบบ 3D” เพื่อดูของจริง</p>
        <PropPicker label="ของที่ตั้งขึ้นมา" max={POP_LIMIT} value={pop.items} onChange={(items) => setPop({ ...pop, items })} />
        <StagePicker label="ฉากหลังป๊อปอัพ" value={pop.stage} onChange={(stage) => setPop({ ...(stage && stage !== "none" && { stage }), items: pop.items })} />
      </>}
      {part === "air" && <>
        <p className="text-sm text-ink-soft">ท้องฟ้าและสีรอบการ์ดในหน้าของผู้รับ</p>
        <SceneField scene={doc.scene} background={doc.background ?? "#FFF9F4"} onPick={(scene) => set({ scene: scene === "studio" ? undefined : scene })} />
        <Swatches label="สีพื้นรอบการ์ด" none="สีเดิม" colors={ASK_BGS} value={doc.background} onPick={(background) => set({ background })} />
      </>}
    </div>
  );
}
