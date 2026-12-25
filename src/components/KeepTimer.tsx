"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Modal from "./Modal";
import Thai from "./Thai";
import { clock, keepLink } from "@/lib/keep";
import { supabase } from "@/lib/supabase";
import type { GiftPeek } from "@/lib/supabase-server";
import { showMark } from "@/lib/watermark";

const noStore = () => () => {};
const timeTh = (ms: number) => new Date(ms).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });

/** The recipient cannot pay for the gift, so this passes the wish on to the maker with a link to that very gift. */
export function AskToKeep({ slug, ended }: { slug: string; ended: boolean }) {
  const [state, setState] = useState<"copied" | "manual" | null>(null);
  const text = () => `${ended ? "ของขวัญที่ส่งมาหมดเวลาแล้ว อยากเปิดดูอีก ช่วยเปิดลิงก์กลับมาให้หน่อยนะ" : "ชอบของขวัญชิ้นนี้มาก อยากเก็บไว้ ช่วยกดเก็บต่อให้หน่อยนะ"} ${keepLink(slug)}`;
  const href = useSyncExternalStore(noStore, () => `https://line.me/R/msg/text/?${encodeURIComponent(text())}`, () => undefined);
  const share = async () => {
    if (navigator.share) {
      try {
        return await navigator.share({ text: text() });
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text());
      setState("copied");
    } catch {
      setState("manual");
    }
  };
  return (
    <div className="space-y-2">
      {/* a real link: LINE's own browser may block window.open. Only ever shown after hydration or a tap, except on the "link ended" page */}
      <a className="btn w-full bg-[var(--brand-line)] text-ink" href={href} target="_blank" rel="noreferrer">บอกคนส่งทาง LINE</a>
      <button className="btn btn-ghost w-full" onClick={share}>{state === "copied" ? "คัดลอกข้อความแล้ว" : "แชร์ทางอื่น"}</button>
      {state === "copied" && <p role="status" className="sr-only">คัดลอกข้อความแล้ว</p>}
      {state === "manual" && <textarea readOnly rows={3} className="field text-sm" aria-label="ข้อความถึงคนส่ง" value={text()} onFocus={(e) => e.target.select()} />}
    </div>
  );
}

/** How long a free gift can still be opened. Checks again on focus and at zero, so an upgrade shows up on an open page. */
export default function KeepTimer({ slug, senderName, expiresAt, serverNow }: {
  slug: string; senderName: string | null; expiresAt: string; serverNow?: string;
}) {
  const [skew] = useState(() => (serverNow ? Date.parse(serverNow) - Date.now() : 0));
  const [left, setLeft] = useState(() => Date.parse(expiresAt) - Date.now() - skew);
  const [open, setOpen] = useState(false);
  const [keptUntil, setKeptUntil] = useState<string | null>(null);
  const until = useRef(Date.parse(expiresAt));
  const ended = left <= 0;

  useEffect(() => {
    const t = setInterval(() => setLeft(until.current - Date.now() - skew), 1000);
    return () => clearInterval(t);
  }, [skew]);

  useEffect(() => {
    if (keptUntil) return;
    let active = true;
    const check = async () => {
      const { data } = await supabase().rpc("peek_gift", { p_slug: slug });
      const at = (data as GiftPeek | null)?.expires_at;
      if (!active || !at || Date.parse(at) <= until.current) return;
      // only an upgrade moves the end of a sent gift
      until.current = Date.parse(at);
      showMark(false);
      setOpen(false);
      setKeptUntil(at);
    };
    const visible = () => { if (!document.hidden) void check(); };
    // the page may stay open long after the end: keep looking, only less often
    const t = setInterval(visible, 60_000);
    if (ended) void check();
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [slug, ended, keptUntil]);

  const [thanks, setThanks] = useState(true);
  useEffect(() => {
    if (!keptUntil) return;
    const t = setTimeout(() => setThanks(false), 12_000);
    return () => clearTimeout(t);
  }, [keptUntil]);

  const place = "fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] right-3 z-30"; // the song player has the other corner
  if (keptUntil) return thanks ? <p role="status" className={`${place} max-w-[70vw] rounded-2xl border-2 border-ink bg-mint px-3 py-2 text-sm font-bold`}>เก็บของขวัญไว้แล้ว เปิดได้ถึง {timeTh(Date.parse(keptUntil))}</p> : null;
  return (
    <>
      {/* room to scroll the last button of a gift clear of the timer */}
      <div aria-hidden className="h-16" />
      <button onClick={() => setOpen(true)} aria-haspopup="dialog"
        className={`${place} flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink px-3 text-sm font-bold ${left < 600_000 ? "bg-pink" : "bg-butter"}`}>
        {ended ? "ลิงก์หมดเวลา" : <><span className="sr-only">ลิงก์</span>เหลือ <span className="tabular-nums">{clock(left)}</span></>}
      </button>
      {open && (
        <Modal title="เก็บของขวัญไว้" close={() => setOpen(false)}>
          <div className="fixed inset-0 z-[var(--z-overlay)] grid place-items-center overflow-y-auto bg-ink/50 p-4">
            <div className="sticker w-full max-w-sm space-y-3 bg-white p-5 text-center">
              <h2 className="font-display text-xl font-bold"><Thai>{ended ? "ลิงก์นี้หมดเวลาแล้ว" : "อยากเก็บของขวัญนี้ไว้ไหม"}</Thai></h2>
              <p className="text-sm">{ended ? "ปิดหน้านี้แล้วจะเปิดดูอีกไม่ได้" : `เปิดดูได้ถึง ${timeTh(Date.parse(expiresAt))}`}<br />ให้{senderName ? ` ${senderName} ` : "คนส่ง"}กดเก็บต่อได้ โดยใช้ลิงก์เดิม</p>
              <AskToKeep slug={slug} ended={ended} />
              <button className="min-h-11 w-full text-sm underline" onClick={() => setOpen(false)}>กลับไปดูของขวัญ</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
