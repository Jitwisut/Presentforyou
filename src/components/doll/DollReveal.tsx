"use client";

import Image from "next/image";
import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReplyPanel, { useFloaters } from "../ReplyPanel";
import Watermark from "../Watermark";
import type { DollSceneHandle } from "./DollScene";
import { Scene as DollScene } from "./LazyScene";
import { sceneOf, storySky } from "@/lib/skies";
import type { FriendDoll } from "./friends";
import { ANIMAL_BY_ID, type DollDoc } from "@/lib/doll";
import { composeStory, shareOrDownload } from "@/lib/media";

const Selfie = dynamic(() => import("../Selfie"), { ssr: false });

type Stage = "card" | "yarn" | "knit" | "dress" | "done";

const KNIT_MS = 6500;

/** Accessories pop on in the order buildDoll lists them. */
function extraCount(d: DollDoc) {
  return [d.back.kind, d.neck.kind, d.glasses.kind, d.pose === "hug" ? "heart" : d.hold.kind, d.head.kind].filter((k) => k !== "none").length;
}

let ac: AudioContext | null = null;
/** A plush-toy squeak (when no voice was recorded). Must run inside the tap handler. */
function squeak() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ac ??= new AC();
  if (ac.state === "suspended") void ac.resume();
  const t = ac.currentTime;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(820, t);
  o.frequency.exponentialRampToValueAtTime(1500, t + 0.07);
  o.frequency.exponentialRampToValueAtTime(1050, t + 0.2);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + 0.26);
}

function Confetti() {
  const bits = useMemo(
    () => Array.from({ length: 60 }, (_, i) => ({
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

export interface DollRevealProps {
  doc: DollDoc;
  senderName: string | null;
  friends: FriendDoll[];
  slug?: string;
  preview?: boolean;
  expiresAt?: string | null;
}

export default function DollReveal({ doc, senderName, friends, slug, preview, expiresAt }: DollRevealProps) {
  const Container = preview ? "section" : "main";
  const Title = preview ? "h2" : "h1";
  const scene = useRef<DollSceneHandle | null>(null);
  const [stage, setStage] = useState<Stage>(doc.card.text.trim() ? "card" : "yarn");
  const knit = useRef(0);
  const [pct, setPct] = useState(0);
  const [shown, setShown] = useState(0);
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [selfie, setSelfie] = useState(false);
  const [party, setParty] = useState(0);
  const [squeezes, setSqueezes] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const floaters = useFloaters();
  const voice = useRef<HTMLAudioElement | null>(null);
  const total = extraCount(doc);
  const animal = ANIMAL_BY_ID[doc.animal];

  // preload the voice so a squeeze can play it straight from the tap (iOS drops play() after an await)
  useEffect(() => {
    if (!doc.media.voice) return;
    const a = new Audio(doc.media.voice);
    a.preload = "auto";
    voice.current = a;
    return () => {
      a.pause();
      voice.current = null;
    };
  }, [doc.media.voice]);

  // knitting: 0 → 1 over a few seconds, eased
  useEffect(() => {
    if (stage !== "knit") return;
    const start = performance.now() - knit.current * KNIT_MS;
    let raf = 0, lastPct = -1;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / KNIT_MS);
      knit.current = t;
      const p = Math.round(t * 100);
      if (p !== lastPct) setPct((lastPct = p));
      if (t >= 1) {
        setStage("dress");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  // dressing: accessories pop on one by one, then the friends hop in
  useEffect(() => {
    if (stage !== "dress") return;
    if (shown >= total) {
      const t = setTimeout(() => {
        setStage("done");
        setParty((p) => p + 1);
      }, 350);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setShown((n) => n + 1), 450);
    return () => clearTimeout(t);
  }, [stage, shown, total]);

  const startKnit = () => {
    knit.current = 0;
    setShown(0);
    setStage("knit");
  };
  const skip = () => {
    knit.current = 1;
    setShown(total);
    setStage("done");
    setParty((p) => p + 1);
  };

  const onSqueeze = useCallback(() => {
    if (stage !== "done" && stage !== "dress") return;
    const v = voice.current;
    if (v) {
      v.currentTime = 0;
      void v.play().then(() => setSaveError("")).catch(() => setSaveError("เล่นเสียงไม่ได้ ลองบีบตุ๊กตาอีกครั้ง"));
    } else squeak();
    floaters.add("♥");
    setSqueezes((n) => n + 1);
  }, [stage, floaters]);

  const onFriendTap = (i: number) => {
    setActive(i);
    document.getElementById(`friend-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const save = async (kind: "image" | "video") => {
    setSaveError("");
    setBusy(kind);
    try {
      if (kind === "image") {
        const png = await scene.current?.snapshot();
        if (!png) throw new Error("capture");
        await shareOrDownload(await composeStory(png, doc.background, doc.floating || (senderName ? `ตุ๊กตาถักจาก ${senderName}` : ""), storySky(doc)), "my-doll.png");
      } else {
        const v = await scene.current?.recordSpin(4);
        if (!v) throw new Error("capture");
        await shareOrDownload(v.blob, `my-doll.${v.ext}`);
      }
    } catch {
      setSaveError("บันทึกไฟล์ไม่ได้ ลองอีกครั้งหรือเปิดในเบราว์เซอร์อื่น");
    } finally {
      setBusy(null);
    }
  };

  if (stage === "card") {
    return (
      <Container id={preview ? undefined : "main-content"} tabIndex={preview ? undefined : -1} className="flex min-h-[80dvh] items-center justify-center px-5 py-10" style={{ background: doc.background }}>
        <div className="pop-in w-full max-w-md">
          <Title className="sr-only">ข้อความ{senderName ? `จาก ${senderName}` : "ถึงคุณ"}</Title>
          <div className="sticker bg-white p-6 sm:p-8" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, #E7DEFF 31px 33px)" }}>
            {doc.card.to && <p className="font-display text-lg font-bold">ถึง {doc.card.to}</p>}
            <p className="font-display mt-3 whitespace-pre-wrap text-lg leading-8">{doc.card.text}</p>
            {doc.card.from && <p className="font-display mt-4 text-right text-lg font-bold">— {doc.card.from}</p>}
          </div>
          <button className="btn btn-primary mt-6 w-full py-3 text-lg" onClick={() => setStage("yarn")}>ไปดูของขวัญ</button>
        </div>
      </Container>
    );
  }

  const done = stage === "done";
  const heading = sceneOf(doc).dark ? "text-white drop-shadow-[0_2px_4px_rgba(32,38,79,.6)]" : "drop-shadow-[0_2px_0_white]";
  const notes = friends.filter((f) => f.message?.trim() || f.name);

  return (
    <Container id={preview ? undefined : "main-content"} tabIndex={preview ? undefined : -1} className="min-h-dvh" style={{ background: doc.background }}>
      <section className="relative h-[70dvh] min-h-[400px]">
        <DollScene
          handle={scene}
          doc={doc}
          knit={knit}
          extrasShown={done ? total : shown}
          friends={friends.map((f) => f.flower)}
          showFriends={done}
          onSqueeze={onSqueeze}
          onFriendTap={onFriendTap}
          autoRotate={false}
          className="h-full w-full"
        />
        {party > 0 && <Confetti key={party} />}
        <Watermark />
        {floaters.layer}

        <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2 px-4 text-center">
          {stage === "yarn" && (
            <>
              <Title className={`font-display text-2xl font-bold ${heading}`}>{senderName ? `${senderName} ถักอะไรมาให้นะ?` : "มีไหมพรมม้วนหนึ่งมาถึงคุณ"}</Title>
              <button className="btn btn-primary pointer-events-auto px-6 py-3 text-lg" onClick={startKnit}>เริ่มถัก</button>
            </>
          )}
          {stage === "knit" && <Title className={`font-display text-2xl font-bold ${heading}`}>กำลังถัก… {pct}%</Title>}
          {stage === "dress" && <Title className={`font-display text-2xl font-bold ${heading}`}>แต่งตัวนิดนึง…</Title>}
          {done && (
            <>
              {doc.floating ? (
                <p className={`font-display pop-in text-3xl font-bold ${heading}`}>{doc.floating}</p>
              ) : (
                <Title className={`font-display pop-in text-3xl font-bold ${heading}`}>{doc.name || animal.th}{doc.partner ? " กับ " + (doc.partnerName || ANIMAL_BY_ID[doc.partner].th) : "ถักของคุณ"}</Title>
              )}
              <p className="sticker-sm pop-in bg-white/90 px-3 py-1 text-sm font-bold">{squeezes ? `บีบไปแล้ว ${squeezes} ครั้ง` : `แตะเพื่อบีบ${doc.media.voice ? " มันจะพูดกับคุณ" : ""}`}</p>
            </>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-8 flex flex-wrap items-center justify-center gap-2 px-4">
          {(stage === "knit" || stage === "dress") && <button className="btn btn-ghost bg-white" onClick={skip}>ข้าม</button>}
          {done && (
            <>
              <button className="btn btn-primary" onClick={() => setSelfie(true)}>ถ่ายรูปคู่ตุ๊กตา</button>
              <button className="btn btn-ghost bg-white" onClick={startKnit}>ถักให้ดูอีกรอบ</button>
            </>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-lg space-y-5 px-4 pb-16 pt-4">

        {done && notes.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold">ตุ๊กตาจิ๋วจากเพื่อน ๆ</h2>
            {notes.map((f, i) => (
              <div id={`friend-${i}`} key={i} className={`sticker-sm pop-in flex gap-3 p-3 transition ${active === i ? "bg-butter" : "bg-white"}`} style={{ animationDelay: `${i * 0.1}s` }}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink text-lg" style={{ background: f.flower.color }}><Image src={`/dolls/${f.flower.animal}.webp`} width={32} height={32} alt={ANIMAL_BY_ID[f.flower.animal].th} unoptimized /></span>
                <div>
                  <b>{f.name}</b>
                  {f.message && <p className="whitespace-pre-wrap text-sm">{f.message}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {done && (
          <>
            {slug && !preview && <ReplyPanel slug={slug} senderName={senderName} onFloat={floaters.add} />}
            {preview && <p className="sticker-sm bg-butter p-3 text-sm">ผู้รับจะตอบกลับด้วยอีโมจิหรือข้อความตรงนี้ และคุณจะเห็นที่ “ของขวัญของฉัน”</p>}
            {doc.media.voice && (
              <div className="sticker-sm bg-white p-3">
                <p className="mb-2 text-sm font-bold">เสียงของตุ๊กตา</p>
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
            {!preview && <Link href="/crochet?from=gift" className="btn btn-primary w-full">ถักตุ๊กตาตอบกลับ</Link>}
            {expiresAt && (
              <p className="text-center text-xs text-ink-soft">
                เปิดดูได้ถึง {new Date(expiresAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            )}
          </>
        )}
      </div>

      {selfie && (
        <Selfie
          title="ถ่ายรูปคู่ตุ๊กตา"
          background={doc.background}
          filename="photo-with-doll.jpg"
          hint="ลากตุ๊กตาเพื่อหมุนหามุมสวย ๆ"
          onClose={() => setSelfie(false)}
          scene={(h) => <DollScene handle={h as React.RefObject<DollSceneHandle | null>} doc={doc} transparent className="h-full w-full" />}
        />
      )}
    </Container>
  );
}
