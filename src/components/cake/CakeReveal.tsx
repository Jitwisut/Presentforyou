"use client";

import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import ReplyPanel, { useFloaters } from "../ReplyPanel";
import Watermark from "../Watermark";
import { Scene as CakeScene, preload } from "./LazyScene";
import type { BoxStage, CakeSceneHandle, CutStage } from "./CakeScene";
import { candleList, fillingOf, flavorOf, type CakeDoc, type CandleGift } from "@/lib/cake";
import { chime, useBlow } from "@/lib/useBlow";
import { sceneOf, storySky } from "@/lib/skies";
import { composeStory, shareOrDownload } from "@/lib/media";

const CakeSelfie = dynamic(() => import("./CakeSelfie"), { ssr: false });

type Stage = "card" | "box" | "wish" | "blown" | "cut" | "served";

export interface CakeRevealProps {
  doc: CakeDoc;
  senderName: string | null;
  friends: { name: string; message?: string; flower: CandleGift }[];
  slug?: string;
  preview?: boolean;
  expiresAt?: string | null;
  unlockAt?: string | null;
  serverNow?: string | null;
}

/** Fraction of the link's life left, on the server's clock (candles melt with it). */
function useMelt(expiresAt?: string | null, unlockAt?: string | null, serverNow?: string | null) {
  const [skew] = useState(() => (serverNow ? new Date(serverNow).getTime() - Date.now() : 0));
  const calc = () => {
    if (!expiresAt || !unlockAt) return 1;
    const end = new Date(expiresAt).getTime(), start = new Date(unlockAt).getTime();
    const f = (end - (Date.now() + skew)) / Math.max(1, end - start);
    return Math.max(0.28, Math.min(1, 0.28 + f * 0.72));
  };
  const [melt, setMelt] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setMelt(calc()), 60_000);
    return () => clearInterval(t);
  });
  return melt;
}

function Confetti() {
  const bits = useMemo(
    () => Array.from({ length: 70 }, (_, i) => ({
      left: `${(i * 37) % 100}%`, dx: `${((i * 53) % 40) - 20}vw`, dur: `${2.2 + ((i * 7) % 10) / 6}s`, delay: `${((i * 13) % 12) / 20}s`,
      bg: ["#FF8FAB", "#FFD166", "#8AD0B3", "#8EC5FF", "#C3A6FF", "#FFFFFF"][i % 6], rot: (i * 47) % 180,
    })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {bits.map((b, i) => (
        <span key={i} className="confetti-bit border border-ink/30" style={{ left: b.left, background: b.bg, rotate: `${b.rot}deg`, ["--dx" as string]: b.dx, ["--dur" as string]: b.dur, ["--delay" as string]: b.delay }} />
      ))}
    </div>
  );
}

export default function CakeReveal({ doc, senderName, friends, slug, preview, expiresAt, unlockAt, serverNow }: CakeRevealProps) {
  const Container = preview ? "section" : "main";
  const Title = preview ? "h2" : "h1";
  const scene = useRef<CakeSceneHandle | null>(null);
  const [stage, setStage] = useState<Stage>(doc.card.text.trim() ? "card" : "box");
  const [box, setBox] = useState<BoxStage>("closed");
  const [cut, setCut] = useState<CutStage>("none");
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [selfie, setSelfie] = useState(false);
  const [party, setParty] = useState(0);
  const floaters = useFloaters();
  const heading = sceneOf(doc).dark ? "text-white drop-shadow-[0_2px_4px_rgba(32,38,79,.6)]" : "drop-shadow-[0_2px_0_white]";
  // fetch the 3D code while the card is being read
  useEffect(preload, []);
  const melt = useMelt(expiresAt, unlockAt, serverNow);
  const candles = useMemo(() => candleList(doc, friends), [doc, friends]);
  const [lit, setLit] = useState<Set<string>>(() => new Set(candles.map((c) => c.id)));
  const blow = useBlow(stage === "wish");
  const { stop: stopMic, hold: holdBlow } = blow;
  const holding = useRef(false);

  // blowing puts candles out one by one; a stronger / longer breath gets more of them
  useEffect(() => {
    if (stage !== "wish") return;
    let acc = 0, last = performance.now(), raf = 0;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const lv = blow.level.current;
      if (lv > 0.4) acc += dt * (0.6 + lv);
      else acc = Math.max(0, acc - dt * 0.5);
      if (acc > 260) {
        acc = 0;
        setLit((prev) => {
          if (!prev.size) return prev;
          const ids = [...prev];
          const next = new Set(prev);
          next.delete(ids[Math.floor(Math.random() * ids.length)]);
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, blow.level]);

  useEffect(() => {
    if (stage === "wish" && lit.size === 0) {
      stopMic();
      holdBlow(false);
      chime();
      const t = setTimeout(() => {
        setStage("blown");
        setParty((p) => p + 1);
      }, 700);
      return () => clearTimeout(t);
    }
  }, [lit.size, stage, stopMic, holdBlow]);

  const tapBox = () => {
    if (stage !== "box") return;
    if (box === "closed") setBox("untied");
    else if (box === "untied") setBox("lidoff");
    else if (box === "lidoff") {
      setBox("open");
      setTimeout(() => {
        setBox("gone");
        if (candles.length) setStage("wish");
        else {
          setStage("blown");
          setParty((p) => p + 1);
        }
      }, 1300);
    }
  };

  const relight = () => {
    setLit(new Set(candles.map((c) => c.id)));
    setCut("none");
    setStage("wish");
  };

  const save = async (kind: "image" | "video") => {
    setSaveError("");
    setBusy(kind);
    try {
      if (kind === "image") {
        const png = await scene.current?.snapshot();
        if (!png) throw new Error("capture");
        await shareOrDownload(await composeStory(png, doc.background, doc.floating || (senderName ? `เค้กจาก ${senderName}` : ""), storySky(doc)), "my-cake.png");
      } else {
        const v = await scene.current?.recordSpin(4);
        if (!v) throw new Error("capture");
        await shareOrDownload(v.blob, `my-cake.${v.ext}`);
      }
    } catch {
      setSaveError("บันทึกไฟล์ไม่ได้ ลองอีกครั้งหรือเปิดในเบราว์เซอร์อื่น");
    } finally {
      setBusy(null);
    }
  };

  const BOX_STEP: Record<BoxStage, [string, string]> = {
    closed: ["มีเค้กมาส่งถึงคุณ", "1. แกะโบว์"],
    untied: ["อีกนิด…", "2. ยกฝาออก"],
    lidoff: ["พร้อมแล้ว", "3. เปิดกล่อง"],
    open: ["ว้าว!", ""],
    gone: ["", ""],
  };

  if (stage === "card") {
    return (
      <Container id={preview ? undefined : "main-content"} tabIndex={preview ? undefined : -1} className="flex min-h-[80dvh] items-center justify-center px-5 py-10" style={{ background: doc.background }}>
        <div className="pop-in w-full max-w-md">
          <div className="sticker bg-white p-6 sm:p-8" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, #E7DEFF 31px 33px)" }}>
            {doc.card.to && <p className="font-display text-lg font-bold">ถึง {doc.card.to}</p>}
            <p className="font-display mt-3 whitespace-pre-wrap text-lg leading-8">{doc.card.text}</p>
            {doc.card.from && <p className="font-display mt-4 text-right text-lg font-bold">— {doc.card.from}</p>}
          </div>
          <button className="btn btn-primary mt-6 w-full py-3 text-lg" onClick={() => setStage("box")}>เปิดกล่องเค้ก</button>
        </div>
      </Container>
    );
  }

  const wishes = friends.filter((f) => f.message?.trim());
  const served = stage === "served";

  return (
    <Container id={preview ? undefined : "main-content"} tabIndex={preview ? undefined : -1} className="min-h-dvh" style={{ background: doc.background }}>
      <section className="relative h-[70dvh] min-h-[400px]">
        <CakeScene
          handle={scene}
          doc={doc}
          friends={friends}
          lit={lit}
          melt={melt}
          blow={blow.level}
          box={box}
          onBoxTap={tapBox}
          cut={cut}
          autoRotate={stage === "blown" || served}
          className="h-full w-full"
        />
        {party > 0 && <Confetti key={party} />}
        <Watermark />
        {floaters.layer}

        <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2 px-4 text-center">
          {stage === "box" && (
            <>
              <Title className={`font-display text-2xl font-bold ${heading}`}>{BOX_STEP[box][0]}</Title>
              {BOX_STEP[box][1] && <button className="btn btn-primary pointer-events-auto" onClick={tapBox}>{BOX_STEP[box][1]}</button>}
            </>
          )}
          {stage !== "box" && doc.floating && <p className={`font-display pop-in text-3xl font-bold ${heading}`}>{doc.floating}</p>}
          {stage === "wish" && <Title className={`font-display text-2xl font-bold ${heading}`}>อธิษฐานแล้วเป่าเทียนเลย</Title>}
          {stage === "blown" && <Title className={`font-display pop-in text-3xl font-bold ${heading}`}>สุขสันต์วันเกิด!</Title>}
          {stage === "cut" && <Title className={`font-display text-2xl font-bold ${heading}`}>ตัดชิ้นนี้นะ?</Title>}
          {served && <p className="sticker-sm pop-in bg-white/90 px-3 py-1 text-sm font-bold">ข้างในเป็น {flavorOf(doc.flavor).th} · ไส้{fillingOf(doc.filling).th}</p>}
        </div>

        <div className="absolute inset-x-0 bottom-8 flex flex-wrap items-center justify-center gap-2 px-4">
          {stage === "wish" && (
            <>
              <button
                className="btn btn-primary select-none px-6 py-3 text-lg"
                style={{ touchAction: "none" }}
                onPointerDown={(e) => {
                  holding.current = true;
                  blow.hold(true);
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic / already released */ }
                }}
                onPointerUp={() => { holding.current = false; blow.hold(false); }}
                onPointerCancel={() => { holding.current = false; blow.hold(false); }}
                onContextMenu={(e) => e.preventDefault()}
              >
                แตะค้างเพื่อเป่า
              </button>
              {blow.mic !== "on" && blow.mic !== "denied" && (
                <button className="btn btn-ghost bg-white" onClick={() => blow.start()}>{blow.mic === "asking" ? "รอไมค์…" : "เป่าใส่ไมค์จริง"}</button>
              )}
              {blow.mic === "on" && <span className="sticker-sm bg-mint px-3 py-1 text-sm">ฟังอยู่ เป่าเบา ๆ ใส่ไมค์ได้เลย</span>}
              {blow.mic === "denied" && <span className="sticker-sm bg-white px-3 py-1 text-xs">ใช้ไมค์ไม่ได้ แตะค้างแทนนะ</span>}
              <span className="w-full text-center text-xs font-bold text-ink-soft drop-shadow-[0_1px_0_white]">เหลือ {lit.size}/{candles.length} เล่ม</span>
            </>
          )}
          {stage === "blown" && (
            <>
              <button className="btn btn-primary px-6 py-3 text-lg" onClick={() => { setCut("marked"); setStage("cut"); }}>ตัดเค้ก ดูข้างใน</button>
              {candles.length > 0 && <button className="btn btn-ghost bg-white" onClick={relight}>จุดเทียนอีกครั้ง</button>}
            </>
          )}
          {stage === "cut" && (
            <>
              <button className="btn btn-primary px-6" onClick={() => { setCut("served"); setStage("served"); }}>ตัดชิ้นนี้</button>
              <button className="btn btn-ghost bg-white" onClick={() => { setCut("none"); setStage("blown"); }}>ยกเลิก</button>
            </>
          )}
          {served && (
            <>
              <button className="btn btn-primary" onClick={() => setSelfie(true)}>ถ่ายรูปกับเค้ก</button>
              {candles.length > 0 && <button className="btn btn-ghost bg-white" onClick={relight}>จุดเทียนอีกครั้ง</button>}
            </>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-lg space-y-5 px-4 pb-16 pt-4">

        {(stage === "blown" || stage === "cut" || served) && wishes.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold">คำอวยพรจากเทียนแต่ละเล่ม</h2>
            {wishes.map((f, i) => (
              <div key={i} className="sticker-sm pop-in flex gap-3 bg-white p-3" style={{ animationDelay: `${i * 0.12}s` }}>
                <span className="mt-1 h-6 w-2.5 shrink-0 rounded-full border-2 border-ink" style={{ background: f.flower.color }} />
                <div>
                  <b>{f.name}</b>
                  <p className="whitespace-pre-wrap text-sm">{f.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {(stage === "blown" || served) && (
          <>
            {slug && !preview && <ReplyPanel slug={slug} senderName={senderName} onFloat={floaters.add} moment={{ kind: "blown" }} />}
            {preview && <p className="sticker-sm bg-butter p-3 text-sm">ผู้รับจะตอบกลับด้วยอีโมจิหรือข้อความตรงนี้ และคุณจะเห็นที่ “ของขวัญของฉัน”</p>}
            {doc.media.voice && (
              <div className="sticker-sm bg-white p-3">
                <p className="mb-2 text-sm font-bold">ข้อความเสียง</p>
                <audio src={doc.media.voice} controls className="w-full" />
              </div>
            )}
            {doc.media.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {doc.media.photos.map((u, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={u} src={u} alt={`รูปที่ ${i + 1}`} className="aspect-square w-full rounded-2xl border-2 border-ink object-cover" style={{ rotate: `${(i - 1) * 3}deg` }} />
                ))}
              </div>
            )}
            {doc.card.text.trim() && (
              <details className="sticker-sm bg-white p-3">
                <summary className="cursor-pointer text-sm font-bold">อ่านการ์ดอีกครั้ง</summary>
                <p className="font-display mt-2 whitespace-pre-wrap leading-7">{doc.card.text}</p>
                {doc.card.from && <p className="font-display mt-2 text-right font-bold">— {doc.card.from}</p>}
              </details>
            )}
            <div className="grid grid-cols-2 gap-2">
              {saveError && <p className="alert-error col-span-full w-full text-sm" role="alert">{saveError}</p>}
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("image")}>{busy === "image" ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}</button>
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => save("video")}>{busy === "video" ? "กำลังอัด…" : "ดาวน์โหลดวิดีโอ"}</button>
            </div>
            {!preview && <Link href="/cake?from=gift" className="btn btn-primary w-full">แต่งเค้กตอบกลับ</Link>}
            {expiresAt && (
              <p className="text-center text-xs text-ink-soft">
                เปิดดูได้ถึง {new Date(expiresAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })} · เทียนจะค่อย ๆ มอดตามเวลา
              </p>
            )}
          </>
        )}
      </div>

      {selfie && <CakeSelfie doc={doc} friends={friends} lit={lit} onClose={() => setSelfie(false)} />}
    </Container>
  );
}
