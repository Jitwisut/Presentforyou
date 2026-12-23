"use client";
// Everything about how the book looks, with small true samples drawn by the same code as the real thing.
import { useEffect, useRef, useState } from "react";
import {
  ASK_BGS, COVERS, COVER_BY_ID, DRIFTS, FONTS, LABELS, LIMITS, PAGE_FRAMES, PAPERS, PATTERNS, PRINTS, PROP_BY_ID, PROP_SHELVES, RAINS, SHELF_PROPS, SKINS, STAGES, TIES, tintOf,
  type AskDoc, type PropId, type PropShelf, type StageId,
} from "@/lib/ask";
import { colorName } from "@/lib/colorName";
import { drawDoodle } from "@/lib/doodles";
import type { DoodleId } from "@/lib/doodles";
import SceneField from "../SceneField";
import Tabs from "../Tabs";
import { Parts } from "../christmas/Decor";
import { label, paperBase, pattern, skin } from "./art";
import { fontFamily } from "./print";
import { cutThumb, stageThumb } from "./thumbs";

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
function Pictures<T extends string>({ items, plain, value, onPick, paint, deps }: {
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

export function Field({ label: text, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-bold">{text}</h3>
      {children}
    </section>
  );
}

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {colors.map((c) => (
        <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={value === c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}

/** Drawn after the first paint, so a long page opens at once. */
function Drawing({ make, className }: { make: () => string; className: string }) {
  const [src, set] = useState(""), draw = useRef(make);
  useEffect(() => {
    const id = requestAnimationFrame(() => set(draw.current()));
    return () => cancelAnimationFrame(id);
  }, []);
  // eslint-disable-next-line @next/next/no-img-element -- drawn on this device
  return src ? <img src={src} alt="" className={className} /> : <span className={className} />;
}

/** Pop-ups by shelf. What is already standing on the page stays in reach whichever shelf is open. */
export function PropPicker({ label: text, value, onChange, max }: { label: string; value: PropId[]; onChange: (v: PropId[]) => void; max: number }) {
  const [shelf, setShelf] = useState<PropShelf>("love");
  const toggle = (id: PropId) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id].slice(-max));
  return (
    <Field label={`${text} ${value.length}/${max}`}>
      <div className="space-y-2">
        {value.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {value.map((id, i) => (
              <button key={`${id}${i}`} className="chip inline-flex min-h-11 items-center gap-1 bg-pink !px-2 text-xs" aria-label={`เอา${PROP_BY_ID[id].th}ออก`} onClick={() => onChange(value.filter((_, k) => k !== i))}>
                <Drawing make={() => cutThumb(id)} className="size-7" />✕
              </button>
            ))}
          </div>
        )}
        <Parts label="หมวดป๊อปอัพ" items={PROP_SHELVES} value={shelf} change={setShelf} />
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {SHELF_PROPS[shelf].map((id) => {
            const on = value.includes(id);
            return (
              <button key={id} aria-pressed={on} onClick={() => toggle(id)} className={`rounded-xl border-2 p-1 text-center text-xs font-semibold leading-4 ${on ? "border-ink bg-pink" : "border-ink/15 bg-white"}`}>
                <Drawing make={() => cutThumb(id)} className="mx-auto block aspect-square w-full max-w-16" />
                {PROP_BY_ID[id].th}
              </button>
            );
          })}
        </div>
      </div>
    </Field>
  );
}

/** Scenery for one page. */
export function StagePicker({ label: text, value, onChange, everywhere }: { label: string; value?: StageId; onChange: (v?: StageId) => void; everywhere?: () => void }) {
  return (
    <Field label={text}>
      <div className="grid grid-cols-4 gap-2">
        {STAGES.map(({ id, th }) => {
          const on = (value ?? "none") === id;
          return (
            <button key={id} aria-pressed={on} onClick={() => onChange(id === "none" ? undefined : id)} className={`overflow-hidden rounded-2xl border-2 border-ink text-xs font-bold ${on ? "bg-ink text-white" : "bg-white"}`}>
              {id === "none" ? <span aria-hidden="true" className="block aspect-[5/3] w-full bg-paper" /> : <Drawing make={() => stageThumb(id)} className="block aspect-[5/3] w-full" />}
              <span className="block border-t-2 border-ink px-0.5 py-1.5 leading-4">{th}</span>
            </button>
          );
        })}
      </div>
      {everywhere && <button className="btn btn-ghost mt-2 w-full text-sm" onClick={everywhere}>{value ? "ใช้ฉากนี้ทุกหน้า" : "เอาฉากออกทุกหน้า"}</button>}
    </Field>
  );
}

const TABS = { cover: "ปก", inside: "ข้างใน", air: "บรรยากาศ" };
const COVER_PARTS = { color: "สี", pattern: "ลาย", skin: "วัสดุ", label: "ป้ายชื่อ", tie: "คาดปก", charms: "ของติดปก" };
const INSIDE_PARTS = { paper: "กระดาษ", frame: "กรอบ", print: "ลายจาง", font: "ตัวอักษร" };
const AIR_PARTS = { sky: "ฉากหลัง", color: "สีพื้น", drift: "ของลอย", rain: "ตอนตอบใช่" };
const RAIN_ART: Record<string, [DoodleId, string[]]> = {
  hearts: ["heart", ["#FF8FAB", "#FFD166", "#9CCBF0"]], petals: ["leaf", ["#FF9DBB", "#FFC4D5", "#FF7FA3"]], stars: ["star", ["#FFD45E", "#C6AEF2", "#F6B93B"]],
  paper: ["bolt", ["#FF7FA3", "#7FB6FF", "#FFD34D"]], gold: ["sparkle", ["#E9B53A", "#F6CC62", "#D9A441"]], snow: ["snowflake", ["#8FC0EE", "#B9D9F6", "#6FA8DD"]], bubbles: ["ghost", ["#9CCBF0", "#FFB3D0", "#C6AEF2"]],
};

export default function AskLook({ doc, update }: { doc: AskDoc; update: (fn: (d: AskDoc) => AskDoc) => void }) {
  const [tab, setTab] = useState<keyof typeof TABS>("cover");
  const [coverPart, setCoverPart] = useState<keyof typeof COVER_PARTS>("color");
  const [insidePart, setInsidePart] = useState<keyof typeof INSIDE_PARTS>("paper");
  const [airPart, setAirPart] = useState<keyof typeof AIR_PARTS>("sky");
  const c = COVER_BY_ID[doc.cover.color], cover = (patch: Partial<AskDoc["cover"]>) => update((d) => ({ ...d, cover: { ...d.cover, ...patch } }));
  const ground = (x: CanvasRenderingContext2D) => { x.fillStyle = c.color; x.fillRect(0, 0, 1024, 1024); };
  const print = (x: CanvasRenderingContext2D, zoom = 1.6) => { x.save(); x.scale(zoom, zoom); x.globalAlpha = 0.45; pattern(x, doc.cover.pattern, 1024 / zoom, 1024 / zoom, c.accent); x.restore(); };
  const hues = `${c.id}|${doc.cover.pattern}`;
  return (
    <div className="space-y-3">
      <Tabs label="ส่วนที่แต่ง" items={TABS} value={tab} onChange={setTab} />
      {tab === "cover" && <>
        <Parts label="แต่งปก" items={COVER_PARTS} value={coverPart} change={setCoverPart} />
        {coverPart === "color" && (
          <div className="flex flex-wrap gap-2.5">
            {COVERS.map((k) => <button key={k.id} aria-label={k.th} title={k.th} aria-pressed={doc.cover.color === k.id} className="swatch" style={{ background: k.color }} onClick={() => cover({ color: k.id })} />)}
          </div>
        )}
        {coverPart === "pattern" && <Pictures items={PATTERNS} value={doc.cover.pattern} onPick={(id) => id && cover({ pattern: id })} deps={c.id}
          paint={(id, x) => { ground(x); x.scale(2, 2); x.globalAlpha = 0.6; pattern(x, id!, 512, 512, c.accent); }} />}
        {coverPart === "skin" && <Pictures items={SKINS} plain="กระดาษเรียบ" value={doc.cover.skin} onPick={(id) => cover({ skin: id })} deps={c.id}
          paint={(id, x) => { ground(x); if (id && id !== "foil") { x.scale(1.7, 1.7); skin(x, id, 1024, 1024, !!c.pale); } else if (id) skin(x, id, 1024, 1024, !!c.pale); }} />}
        {coverPart === "label" && <Pictures items={LABELS} plain="แบบเดิม" value={doc.cover.label} onPick={(id) => cover({ label: id })} deps={hues}
          paint={(id, x) => {
            ground(x); print(x);
            x.translate(512, 512);
            const { path } = label(id), face = fontFamily(doc.font);
            if (id !== "none") { x.fillStyle = "#FFFFFF"; x.shadowColor = "rgba(59,47,74,.3)"; x.shadowBlur = 6; x.fill(path); x.shadowColor = "transparent"; }
            x.fillStyle = id === "none" ? c.ink : "#3B2F4A"; x.font = `${face.weight} 210px ${face.fam}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("ชื่อ", 0, id === "heart" || id === "banner" ? -40 : 10);
          }} />}
        {coverPart === "tie" && <Pictures items={TIES} plain="ไม่คาด" value={doc.cover.tie} onPick={(id) => cover({ tie: id })} deps={hues} paint={(id, x) => { ground(x); print(x); tie(x, id); }} />}
        {coverPart === "charms" && <PropPicker label="ติดบนปก" max={LIMITS.charms} value={doc.cover.charms ?? []} onChange={(charms) => cover({ charms: charms.length ? charms : undefined })} />}
      </>}
      {tab === "inside" && <>
        <Parts label="แต่งหน้ากระดาษ" items={INSIDE_PARTS} value={insidePart} change={setInsidePart} />
        {insidePart === "paper" && <Swatches colors={PAPERS} value={doc.paper} onChange={(paper) => update((d) => ({ ...d, paper }))} />}
        {insidePart === "frame" && <Pictures items={PAGE_FRAMES} plain="เส้นปะ" value={doc.frame} onPick={(frame) => update((d) => ({ ...d, frame }))} deps={`${c.id}|${doc.paper}`}
          paint={(frame, x) => { if (!frame || ["double", "lace"].includes(frame)) x.scale(2.4, 2.4); paperBase(x, 1024, 1024, { ...doc, print: undefined, frame }); }} />}
        {insidePart === "print" && <Pictures items={PRINTS} plain="ไม่มีลาย" value={doc.print} onPick={(id) => update((d) => ({ ...d, print: id }))} deps={`${c.id}|${doc.paper}`}
          paint={(id, x) => { x.fillStyle = doc.paper; x.fillRect(0, 0, 1024, 1024); if (id) { x.scale(2, 2); x.globalAlpha = 0.45; pattern(x, id, 512, 512, tintOf(c)); } }} />}
        {insidePart === "font" && (
          <div className="flex flex-wrap gap-2">
            {FONTS.map((f) => <button key={f.id} className="chip text-sm" aria-pressed={doc.font === f.id} style={{ fontFamily: `var(${f.cssVar})` }} onClick={() => update((d) => ({ ...d, font: f.id }))}>{f.th} ก ข ค</button>)}
          </div>
        )}
        <p className="text-sm text-ink-soft">ฉากตั้งในแต่ละหน้าเลือกได้ในขั้น “ฉาก”</p>
      </>}
      {tab === "air" && <>
        <Parts label="แต่งบรรยากาศ" items={AIR_PARTS} value={airPart} change={setAirPart} />
        {airPart === "sky" && <SceneField scene={doc.scene} background={doc.background} onPick={(scene) => update((d) => ({ ...d, scene: scene === "studio" ? undefined : scene }))} />}
        {airPart === "color" && <Swatches colors={ASK_BGS} value={doc.background} onChange={(background) => update((d) => ({ ...d, background }))} />}
        {airPart === "drift" && <Pictures items={DRIFTS} plain="แบบเดิม" value={doc.drift} onPick={(drift) => update((d) => ({ ...d, drift }))} deps={doc.background}
          paint={(id, x) => { x.fillStyle = doc.background; x.fillRect(0, 0, 1024, 1024); (id ? DRIFTS.find((k) => k.id === id)!.items : (["cloud", "heart", "star"] as PropId[])).slice(0, 4).forEach((prop, i) => stamp(x, prop, i)); }} />}
        {airPart === "rain" && <>
          <p className="text-sm text-ink-soft">สิ่งที่โปรยลงมาเมื่อเขาตอบใช่</p>
          <Pictures items={RAINS} plain="หัวใจ" value={doc.rain} onPick={(rain) => update((d) => ({ ...d, rain }))} deps=""
            paint={(id, x) => {
              x.fillStyle = "#FFF6F8"; x.fillRect(0, 0, 1024, 1024);
              const [art, tones] = RAIN_ART[id ?? "hearts"];
              for (let i = 0; i < 9; i++) {
                const a = 190 + (i % 3) * 320, b = 180 + Math.floor(i / 3) * 330, tone = tones[i % 3];
                if (id === "bubbles") { x.strokeStyle = tone; x.lineWidth = 26; x.beginPath(); x.arc(a, b, 60 + (i % 4) * 18, 0, 7); x.stroke(); }
                else if (id === "paper") { x.save(); x.translate(a, b); x.rotate(i); x.fillStyle = tone; x.fillRect(-45, -90, 90, 180); x.restore(); }
                else drawDoodle(x, art, a, b, 190 + (i % 3) * 30, (i % 5) * 0.4 - 0.8, tone);
              }
            }} />
        </>}
      </>}
    </div>
  );
}

function tie(x: CanvasRenderingContext2D, id: string | undefined) {
  const band = (color: string, h: number) => { x.fillStyle = color; x.fillRect(0, 512 - h / 2, 1024, h); };
  if (id === "bow") { band("#F27C97", 90); drawDoodle(x, "bow", 512, 512, 460, 0, "#F27C97"); }
  else if (id === "seal") { band("#C9A574", 26); x.fillStyle = "#B8344A"; x.beginPath(); x.arc(512, 512, 200, 0, 7); x.fill(); drawDoodle(x, "heart", 512, 512, 190, 0, "#E0788A"); }
  else if (id === "lace") { x.fillStyle = "#FFFFFF"; band("#FFFFFF", 150); x.beginPath(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { x.moveTo(64 + i * 114 + 62, 512 + s * 80); x.arc(64 + i * 114, 512 + s * 80, 62, 0, 7); } x.fill(); x.fillStyle = "rgba(90,40,70,.35)"; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(64 + i * 114, 512, 20, 36, 0, 0, 7); x.fill(); } }
  else if (id === "belt") { band("#A06A42", 190); x.strokeStyle = "#F3D3A2"; x.lineWidth = 14; x.setLineDash([50, 34]); for (const y of [440, 584]) { x.beginPath(); x.moveTo(0, y); x.lineTo(1024, y); x.stroke(); } x.setLineDash([]); x.strokeStyle = "#F0C15A"; x.lineWidth = 50; x.strokeRect(600, 380, 210, 264); }
  else if (id === "pearls") { for (let i = 0; i < 11; i++) { const y = 420 + 130 * Math.sin((i / 10) * Math.PI); x.fillStyle = "#FFFBF4"; x.strokeStyle = "rgba(120,80,110,.35)"; x.lineWidth = 8; x.beginPath(); x.arc(12 + i * 100, y, 46, 0, 7); x.fill(); x.stroke(); } drawDoodle(x, "heart", 512, 690, 230, 0, "#E9B53A"); }
  else if (id === "washi") for (const [a, b, t, color] of [[180, 180, -0.78, "#FFD98A"], [844, 180, 0.78, "#FFB3C7"], [844, 844, -0.78, "#A9DBC3"], [180, 844, 0.78, "#C6AEF2"]] as [number, number, number, string][]) { x.save(); x.translate(a, b); x.rotate(t); x.fillStyle = color; x.fillRect(-300, -75, 600, 150); x.restore(); }
}

const pictures = new Map<PropId, HTMLImageElement>();
function stamp(x: CanvasRenderingContext2D, id: PropId, i: number) {
  const at: [number, number] = [[90, 80], [560, 130], [130, 560], [580, 590]][i] as [number, number], frame = x.getTransform();
  let img = pictures.get(id);
  const draw = () => { x.save(); x.setTransform(frame); x.drawImage(img!, at[0], at[1], 360, 360); x.restore(); };
  if (!img) { img = new Image(); img.src = cutThumb(id); pictures.set(id, img); }
  if (img.complete) draw(); else img.addEventListener("load", draw, { once: true });
}
