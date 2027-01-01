"use client";
import MoveControls from "../MoveControls";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import PlanSection, { usePackage } from "../PlanSection";
import { GiftEditorPending, GiftLinkField, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";
import { MusicPicker, VoiceRecorder } from "../MediaFields";
import { useGiftDraft } from "@/lib/useGiftDraft";
import { giftUrl, joinUrl } from "@/lib/gifts";
import { uploadMedia } from "@/lib/supabase";
import { resizeImage } from "@/lib/media";
import {
  CARD_FONTS, FACE_KEYS, FACE_TH, LAYER_LIMIT, OCCASIONS, PEN_COLORS, PHOTO_LIMIT, STICKER_COLORS, applyTemplate, newCard, normalizeCard, openerOf, valentineCard,
  type CardDoc, type Face, type FaceKey, type Layer,
} from "@/lib/card";
import StartOffer from "../StartOffer";
import type { Start } from "@/lib/start";
import FaceEditor, { SIZE_RANGE } from "./FaceEditor";
import CardReveal from "./CardReveal";
import { preload } from "./LazyCard";

// The pickers draw true samples of everything, so their code waits until the page itself has been painted.
const waiting = () => <p className="grid min-h-40 place-items-center text-sm text-ink-soft">กำลังเปิดกล่องอุปกรณ์…</p>;
const Templates = dynamic(() => import("./Covers"), { ssr: false, loading: waiting });
const Stickers = dynamic(() => import("./CardLook").then((m) => m.Stickers), { ssr: false, loading: waiting });
const PageLook = dynamic(() => import("./CardLook").then((m) => m.PageLook), { ssr: false, loading: waiting });
const WholeCard = dynamic(() => import("./CardLook").then((m) => m.WholeCard), { ssr: false, loading: waiting });
const Inks = dynamic(() => import("./CardLook").then((m) => m.Inks), { ssr: false });
const PhotoLook = dynamic(() => import("./CardLook").then((m) => m.PhotoLook), { ssr: false });

const TABS = ["เทมเพลต", "ข้อความ", "สติกเกอร์", "รูป", "วาด", "พื้นหลัง", "ทั้งใบ", "เพลง/เสียง", "ส่ง"] as const;
type Tab = (typeof TABS)[number];
const MAX_SONG = 5_000_000;

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

function Swatches({ colors, value, onPick, label }: { colors: string[]; value?: string; onPick: (c: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {colors.map((c) => (
        <button key={c} type="button" aria-label={c} aria-pressed={value?.toLowerCase() === c.toLowerCase()} onClick={() => onPick(c)}
          className="size-9 rounded-full border-2 border-ink aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-lilac-deep" style={{ background: c }} />
      ))}
    </div>
  );
}

/** first: the design a new card opens with, chosen by the calendar on the server. Its occasion is the one the picker opens on. */
export default function CardBuilder({ editId, start, first }: { editId: string | null; start: Start | null; first: number }) {
  const [doc, setDoc] = useState<CardDoc>(() => newCard(first));
  const [hist, setHist] = useState<CardDoc[]>([]);
  const [faceKey, setFaceKey] = useState<FaceKey>("cover");
  const [selected, select] = useState(-1);
  const [tab, setTab] = useState<Tab>("เทมเพลต");
  const [occasion, setOccasion] = useState(doc.occasion);
  const [pen, setPen] = useState({ color: PEN_COLORS[0], width: 8 });
  const [preview, setPreview] = useState(false);
  const [groupLocal, setGroup] = useState<boolean | null>(null);
  const [rights, setRights] = useState(false);
  const [working, setWorking] = useState(false);
  const [note, setNote] = useState("");
  const [step, setStep] = useState(0);
  const docRef = useRef(doc);
  useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  // must be stable: useGiftDraft reloads the draft whenever it changes
  const restore = useCallback((d: CardDoc) => { setDoc(d); setOccasion(d.occasion); }, []);
  const { ready, gift, setGift, loadError, save, startNew, startOffer, closeStartOffer } = useGiftDraft<CardDoc>({
    type: "card", key: "pfy:card", path: "/card", editId, doc, step, setStep, sentStep: 1,
    restore, normalize: normalizeCard, start: start && valentineCard,
  });
  const group = groupLocal ?? gift?.group_mode ?? false;
  const sent = gift?.status === "sent";
  const drawing = tab === "วาด";
  const face = doc.faces[faceKey];
  const layer = face.layers[selected] as Layer | undefined;
  const photos = FACE_KEYS.reduce((n, k) => n + doc.faces[k].layers.filter((l) => l.t === "photo").length, 0);

  const checkpoint = () => setHist((h) => [...h.slice(-29), docRef.current]);
  const setFace = (patch: Face) => setDoc((d) => ({ ...d, faces: { ...d.faces, [faceKey]: patch } }));
  const editLayer = (patch: Partial<Layer>) => layer && setFace({ ...face, layers: face.layers.map((l, i) => (i === selected ? { ...l, ...patch } : l)) });
  const add = (l: Layer) => {
    if (face.layers.length >= LAYER_LIMIT) return setNote(`หน้านี้ใส่ได้สูงสุด ${LAYER_LIMIT} ชิ้น`);
    checkpoint();
    setFace({ ...face, layers: [...face.layers, l] });
    select(face.layers.length);
  };
  const undo = () => {
    const prev = hist[hist.length - 1];
    if (!prev) return;
    setHist(hist.slice(0, -1));
    setDoc(prev);
    select(-1);
  };

  async function addPhoto(file: File) {
    setWorking(true);
    setNote("");
    try {
      if (file.size > 15_000_000) throw Error();
      const data = await readAsDataUrl(await resizeImage(file, 800, "#ffffff"));
      if (data.length > 800_000) throw Error();
      add({ t: "photo", src: data, x: 50, y: 45, size: 52, turn: 0 });
    } catch {
      setNote("อ่านรูปไม่ได้ ลองเลือกรูป JPG หรือ PNG ขนาดไม่เกิน 15 MB");
    } finally {
      setWorking(false);
    }
  }

  async function addSong(file: File) {
    setNote("");
    const ext = /\.m4a$/i.test(file.name) || file.type === "audio/mp4" || file.type === "audio/x-m4a" ? "m4a" : /\.mp3$/i.test(file.name) || file.type === "audio/mpeg" ? "mp3" : null;
    if (!ext) return setNote("รับเฉพาะไฟล์ .mp3 หรือ .m4a (iPhone เล่นไฟล์ชนิดอื่นไม่ได้)");
    if (file.size > MAX_SONG) return setNote("ไฟล์เพลงต้องไม่เกิน 5 MB");
    setWorking(true);
    try {
      const url = await uploadMedia(new Blob([file], { type: ext === "m4a" ? "audio/mp4" : "audio/mpeg" }), ext);
      setDoc((d) => ({ ...d, song: { kind: "upload", value: url, title: file.name.replace(/\.[^.]+$/, "").slice(0, 60) } }));
    } catch {
      setNote("อัปโหลดเพลงไม่สำเร็จ ลองใหม่อีกครั้งนะ");
    } finally {
      setWorking(false);
    }
  }

  // Photos stay on this device as data: URLs until saving, then go to storage.
  async function persist() {
    const faces = { ...doc.faces };
    for (const key of FACE_KEYS) {
      const layers = await Promise.all(faces[key].layers.map(async (l) =>
        l.t === "photo" && l.src?.startsWith("data:") ? { ...l, src: await uploadMedia(await (await fetch(l.src)).blob(), "jpg") } : l));
      faces[key] = { ...faces[key], layers };
    }
    const next = { ...doc, faces };
    setDoc(next);
    return save(next, { sender_name: next.from.trim(), recipient_name: next.to.trim(), group_mode: group });
  }
  const { busy, error, schedule: scheduleChoice, when, setWhen, send, run } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift);

  if (!ready || loadError) return <GiftEditorPending error={loadError} tool="card" />;
  if (preview) return <CardReveal doc={doc} close={() => setPreview(false)} />;
  const locked = !!busy || working;

  return (
    <>
      {startOffer && <StartOffer onKeep={closeStartOffer} onUse={() => {
        checkpoint();
        setDoc(applyTemplate(doc, openerOf("valentine")));
        setOccasion("valentine");
        setStep(0);
        setTab("เทมเพลต");
        setFaceKey("cover");
        select(-1);
        closeStartOffer();
      }} />}
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <p className="mb-5 mt-2 text-center text-sm">แต่งฟรี ส่งฟรี · ผู้รับเปิดดูได้ 1 ชั่วโมง หรือเลือกแพ็กเกจเพื่อให้เปิดได้นานขึ้น</p>
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,380px)_1fr]">
          <div className="space-y-3 md:sticky md:top-4">
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-paper p-1">
              {FACE_KEYS.map((k) => (
                <button key={k} type="button" className="chip min-h-11 px-1 text-sm" aria-pressed={faceKey === k} onClick={() => { setFaceKey(k); select(-1); }}>{FACE_TH[k]}</button>
              ))}
            </div>
            <FaceEditor doc={doc} side={faceKey} face={face} onChange={setFace} checkpoint={checkpoint} selected={selected} select={select} drawing={drawing} pen={pen} />
            <div className="flex gap-2">
              <button className="btn btn-ghost flex-1" disabled={!hist.length} onClick={undo}>เลิกทำ</button>
              <button className="btn btn-ghost flex-1" onPointerDown={preload} onPointerEnter={preload} onFocus={preload} onClick={() => setPreview(true)}>ดูแบบ 3D</button>
            </div>
          </div>

          <section className="sticker min-w-0 space-y-4 bg-white p-4 sm:p-6">
            <fieldset className="min-w-0 space-y-4" disabled={locked}>
              <div className="flex flex-wrap gap-1" role="group" aria-label="เครื่องมือแต่งการ์ด">
                {TABS.map((t) => (
                  <button key={t} className="chip min-h-11 text-sm" aria-pressed={tab === t} onClick={() => { setTab(t); if (["วาด", "พื้นหลัง", "ทั้งใบ"].includes(t)) select(-1); }}>{t}</button>
                ))}
              </div>

              {!drawing && face.layers.length > 0 && (
                <label className="block text-sm font-bold">เลือกชิ้นบนการ์ด
                  <select className="field" value={selected} onChange={e => select(Number(e.target.value))}>
                    <option value={-1}>ไม่เลือก</option>
                    {face.layers.map((part, i) => <option key={i} value={i}>{i+1} · {part.t === "text" ? part.text?.slice(0, 30) || "ข้อความ" : part.t === "photo" ? "รูป" : "สติกเกอร์"}</option>)}
                  </select>
                </label>
              )}
              {layer && !drawing && (
                <div className="space-y-3 rounded-2xl bg-paper p-3">
                  <p className="text-sm font-bold">{layer.t === "text" ? "ข้อความที่เลือก" : layer.t === "photo" ? "รูปที่เลือก" : "สติกเกอร์ที่เลือก"}</p>
                  {layer.t === "text" && (
                    <>
                      <textarea aria-label="ข้อความบนการ์ด" className="field block w-full" rows={3} maxLength={400} value={layer.text} onFocus={checkpoint} onChange={(e) => editLayer({ text: e.target.value })} />
                      <div className="flex flex-wrap gap-2">
                        {CARD_FONTS.map((f) => (
                          <button key={f.id} type="button" className="chip text-sm" aria-pressed={layer.font === f.id} style={{ fontFamily: `var(${f.cssVar})` }} onClick={() => editLayer({ font: f.id })}>{f.label}</button>
                        ))}
                      </div>
                      <Swatches label="สีตัวอักษร" colors={[...PEN_COLORS, "#C73E55", "#2F7F63", "#FFE066"]} value={layer.color} onPick={(color) => editLayer({ color })} />
                      <label className="block text-sm">ความกว้างกล่องข้อความ
                        <input type="range" className="block w-full" min={20} max={96} value={layer.w ?? 80} onChange={(e) => editLayer({ w: Number(e.target.value) })} />
                      </label>
                    </>
                  )}
                  {layer.t === "text" && <Inks layer={layer} onPick={(ink) => { checkpoint(); editLayer({ ink }); }} />}
                  {layer.t === "photo" && <PhotoLook layer={layer} tint={face.tint} edit={(patch) => { checkpoint(); editLayer(patch); }} />}
                  {layer.t === "sticker" && layer.kind && !/^[ep]:/.test(layer.kind) && (
                    <Swatches label="สีสติกเกอร์" colors={STICKER_COLORS} value={layer.color} onPick={(color) => editLayer({ color })} />
                  )}
                  <MoveControls move={(x, y) => {
                    checkpoint();
                    editLayer({ x: Math.max(0, Math.min(100, layer.x + x * 2)), y: Math.max(0, Math.min(100, layer.y + y * 2)) });
                  }} />
                  <label className="block text-sm">ขนาด
                    <input type="range" className="block w-full" min={SIZE_RANGE[layer.t][0]} max={SIZE_RANGE[layer.t][1]} step={0.5} value={layer.size} onChange={(e) => editLayer({ size: Number(e.target.value) })} />
                  </label>
                  <label className="block text-sm">หมุน
                    <input type="range" className="block w-full" min={-180} max={180} value={layer.turn} onChange={(e) => editLayer({ turn: Number(e.target.value) })} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button className="chip text-sm" onClick={() => add({ ...layer, x: Math.min(95, layer.x + 6), y: Math.min(95, layer.y + 6) })}>ทำซ้ำ</button>
                    <button className="chip text-sm" disabled={selected === face.layers.length - 1} onClick={() => { checkpoint(); const l = face.layers.slice(); [l[selected], l[selected + 1]] = [l[selected + 1], l[selected]]; setFace({ ...face, layers: l }); select(selected + 1); }}>เลื่อนขึ้นบน</button>
                    <button className="chip text-sm" disabled={selected === 0} onClick={() => { checkpoint(); const l = face.layers.slice(); [l[selected], l[selected - 1]] = [l[selected - 1], l[selected]]; setFace({ ...face, layers: l }); select(selected - 1); }}>เลื่อนลงล่าง</button>
                    <button className="chip text-sm" onClick={() => { checkpoint(); setFace({ ...face, layers: face.layers.filter((_, i) => i !== selected) }); select(-1); }}>ลบ</button>
                  </div>
                </div>
              )}

              {tab === "เทมเพลต" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {OCCASIONS.map((o) => (
                      <button key={o.id} className="chip min-h-11 text-sm" aria-pressed={occasion === o.id} onClick={() => setOccasion(o.id)}>{o.th}</button>
                    ))}
                  </div>
                  <p className="text-xs text-ink-soft">เลือกเทมเพลตแล้วปกจะเปลี่ยนตามทันที ข้อความและรูปที่คุณใส่ด้านในจะถูกเก็บไว้</p>
                  <Templates occasion={occasion} value={doc.template} onPick={(i) => { checkpoint(); setDoc(applyTemplate(doc, i)); select(-1); setFaceKey("cover"); }} />
                </div>
              )}

              {tab === "ข้อความ" && (
                <button className="btn btn-ghost w-full" onClick={() => add({ t: "text", text: "พิมพ์ข้อความที่นี่", font: "mali", color: "#3B2F4A", x: 50, y: 55, size: 7, w: 80, turn: 0 })}>+ เพิ่มกล่องข้อความ</button>
              )}

              {tab === "สติกเกอร์" && <Stickers add={(kind, color, size) => add({ t: "sticker", kind, color, x: 50, y: 50, size, turn: 0 })} />}

              {tab === "รูป" && (
                <div className="space-y-2">
                  <label className="btn btn-ghost w-full cursor-pointer border-dashed has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                    {working ? "กำลังเตรียมรูป…" : "เลือกรูปใส่ในการ์ด"}
                    <input className="sr-only" type="file" accept="image/*" disabled={photos >= PHOTO_LIMIT || working}
                      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void addPhoto(f); }} />
                  </label>
                  <p className="text-xs text-ink-soft">ใส่ได้ {PHOTO_LIMIT} รูป (ตอนนี้ {photos}) · เมื่อบันทึก รูปจะอัปโหลดไปพื้นที่สาธารณะ ผู้ที่มี URL เปิดดูได้</p>
                </div>
              )}

              {tab === "วาด" && (
                <div className="space-y-3">
                  <p className="text-sm">ลากนิ้วหรือเมาส์บนการ์ดเพื่อเขียน/วาดเอง</p>
                  <Swatches label="สีปากกา" colors={PEN_COLORS} value={pen.color} onPick={(color) => setPen({ ...pen, color })} />
                  <label className="block text-sm">ขนาดเส้น
                    <input type="range" className="block w-full" min={3} max={30} value={pen.width} onChange={(e) => setPen({ ...pen, width: Number(e.target.value) })} />
                  </label>
                  <div className="flex gap-2">
                    <button className="chip btn-danger" disabled={!face.ink.length} onClick={() => { checkpoint(); setFace({ ...face, ink: face.ink.slice(0, -1) }); }}>ลบเส้นล่าสุด</button>
                    <button className="chip btn-danger" disabled={!face.ink.length} onClick={() => { checkpoint(); setFace({ ...face, ink: [] }); }}>ล้างลายมือทั้งหน้า</button>
                  </div>
                </div>
              )}

              {tab === "พื้นหลัง" && (
                <div className="space-y-3">
                  <p className="text-sm font-bold">พื้นหลัง · {FACE_TH[faceKey]}</p>
                  <PageLook face={face} set={(next) => { checkpoint(); setFace(next); }} everywhere={() => {
                    checkpoint();
                    setDoc((d) => ({ ...d, faces: Object.fromEntries(FACE_KEYS.map((k) => [k, { ...face, layers: d.faces[k].layers, ink: d.faces[k].ink }])) as CardDoc["faces"] }));
                  }} />
                </div>
              )}

              {tab === "ทั้งใบ" && <WholeCard doc={doc} set={(patch) => { checkpoint(); setDoc((d) => ({ ...d, ...patch })); }} />}

              {tab === "เพลง/เสียง" && (
                <div className="space-y-4">
                  <MusicPicker value={doc.song.kind === "track" ? doc.song.value : null} onChange={(id) => setDoc({ ...doc, song: id ? { kind: "track", value: id } : { kind: "none" } })} />
                  <div className="rounded-2xl bg-paper p-3">
                    <p className="text-sm font-bold">หรืออัปโหลดเพลงของคุณเอง (.mp3 / .m4a ไม่เกิน 5 MB)</p>
                    <label className="mt-2 flex items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-1 size-5" checked={rights} onChange={(e) => setRights(e.target.checked)} />
                      เพลงนี้ไม่มีลิขสิทธิ์ หรือฉันมีสิทธิ์ใช้งาน และเข้าใจว่าไฟล์จะอยู่ในพื้นที่สาธารณะ ผู้ที่มี URL ฟังได้
                    </label>
                    <label className={`btn btn-ghost mt-2 w-full border-dashed ${rights && !working ? "cursor-pointer" : "opacity-50"}`}>
                      {working ? "กำลังอัปโหลด…" : doc.song.kind === "upload" ? "เปลี่ยนเพลง" : "เลือกไฟล์เพลง"}
                      <input className="sr-only" type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4" disabled={!rights || working}
                        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void addSong(f); }} />
                    </label>
                    {doc.song.kind === "upload" && (
                      <div className="mt-2 flex items-center gap-2">
                        <audio className="h-10 min-w-0 flex-1" controls src={doc.song.value} aria-label={doc.song.title} />
                        <button className="min-h-11 text-sm underline" onClick={() => setDoc({ ...doc, song: { kind: "none" } })}>เอาออก</button>
                      </div>
                    )}
                  </div>
                  <VoiceRecorder value={doc.voice || null} onChange={(url) => setDoc({ ...doc, voice: url ?? "" })} />
                </div>
              )}

              {tab === "ส่ง" && (
                <div className="space-y-4">
                  <div className="flex gap-3">
                    {(["to", "from"] as const).map((k) => (
                      <label key={k} className="min-w-0 flex-1 font-bold">{k === "to" ? "ถึง" : "จาก"}
                        <input className="field mt-1" maxLength={60} value={doc[k]} placeholder="ไม่บังคับ" onChange={(e) => setDoc({ ...doc, [k]: e.target.value })} />
                      </label>
                    ))}
                  </div>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-1 size-5" checked={group} disabled={!!gift?.opened_at} onChange={(e) => setGroup(e.target.checked)} />
                    ชวนเพื่อนมาเซ็นการ์ดด้วยกัน (ได้ลิงก์ให้เพื่อนเขียนคำอวยพรสั้น ๆ ก่อนถึงเวลาเปิด)
                  </label>
                  {group && when === "now" && !sent && (
                    <p role="status" className="sticker-sm bg-butter p-3 text-sm">ถ้าส่งเลย ลิงก์ชวนเพื่อนจะปิดทันที — เลือก “ตั้งเวลาเปิด” ให้เพื่อนมีเวลาเซ็นก่อนนะ</p>
                  )}
                  <GiftSchedule schedule={scheduleChoice} disabled={locked} groupHint={group ? "เพื่อนเซ็นได้จนถึงเวลานี้" : undefined} />
                </div>
              )}
            </fieldset>

            <PlanSection gift={gift} plan={pkg} persist={persist} setGift={setGift} run={run} busy={busy} />
            {!pkg.needsPayment && (
              <button className="btn btn-primary w-full" disabled={locked || !!gift?.opened_at || (group && when === "now" && !sent)} onClick={send}>
                {busy ? "กำลังบันทึก…" : sent ? "บันทึกการแก้ไข" : `สร้างลิงก์การ์ด (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
              </button>
            )}
            {(error || note) && <p role="alert" className="alert-error">{error ?? note}</p>}
            {sent && gift && (
              <>
                {JSON.stringify(normalizeCard(gift.payload)) === JSON.stringify(normalizeCard(doc)) ? (
                  <GiftShare link={giftUrl(gift.slug)} text="การ์ดอวยพรจากฉัน" lineText="มีการ์ดมาให้ ลองเปิดดูนะ" />
                ) : (
                  <p>บันทึกการแก้ไขก่อนแชร์</p>
                )}
                {gift.group_mode && (
                  <div className="space-y-2">
                    <p className="text-sm font-bold">ลิงก์ชวนเพื่อนเซ็น</p>
                    <GiftLinkField link={joinUrl(gift.group_token)} label="ลิงก์ชวนเพื่อนเซ็นการ์ด" />
                  </div>
                )}
                {gift.expires_at && <p className="text-sm">เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH")}</p>}
                <button disabled={locked} className="underline" onClick={() => startNew(() => { const fresh = newCard(first); setDoc(fresh); setOccasion(fresh.occasion); setHist([]); setGroup(null); setWhen("now"); setStep(0); select(-1); })}>ทำการ์ดใบใหม่</button>
              </>
            )}
          </section>
        </div>
      </section>
    </>
  );
}
