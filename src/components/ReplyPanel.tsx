"use client";

import { useRef, useState } from "react";
import { tellSender } from "@/lib/push";
import { supabase } from "@/lib/supabase";
import type { ReplyMoment } from "@/lib/liff";
import LineReplyButton from "./line/LineReplyButton";
import { useForever } from "@/lib/forever";
import SecondGift from "./forever/SecondGift";

const NAMES = ["หัวใจ", "ดาว", "ดอกไม้", "ประกาย", "รอยยิ้ม", "โน้ตเพลง"];
const EMOJIS = ["♥", "★", "✿", "✦", "☺", "♪"];

/** Recipient → sender: emoji reactions (with floating animation) and a thank-you note. */
export default function ReplyPanel({ slug, senderName, onFloat, moment, seen = true }: {
  slug: string;
  senderName: string | null;
  onFloat?: (emoji: string) => void;
  /** what just happened, for the LINE reply card ("opened" when omitted) */
  moment?: ReplyMoment;
  /** false while the first gift is still to be opened on the same page: the second one stays hidden */
  seen?: boolean;
}) {
  const { second } = useForever().extras;
  const [msg, setMsg] = useState("");
  const [sentReply, setSentReply] = useState(false);
  const [sentEmoji, setSentEmoji] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const composing = useRef(false);
  const [error, setError] = useState("");
  const send = async (emoji = "") => {
    if (lock.current || (!emoji && (sentReply || composing.current || !msg.trim()))) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase().rpc("reply_to_gift", {
        p_slug: slug, p_emoji: emoji, p_message: emoji ? "" : msg.trim(),
      });
      if (error || !data) {
        setError(error ? "ส่งไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่" : "ส่งไม่ได้ ลิงก์อาจหมดอายุหรือมีคำตอบครบแล้ว");
        return;
      }
      tellSender(slug, "reply");
      if (emoji) {
        setSentEmoji(emoji);
        onFloat?.(emoji);
      } else setSentReply(true);
    } catch {
      setError("ยังยืนยันการส่งไม่ได้ ตรวจการเชื่อมต่ออีกครั้ง");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const panel = (
    <div className="sticker @container bg-white p-4 text-center">
      <p className="text-sm text-ink-soft">กดส่งความรู้สึกกลับไปหา{senderName ? ` ${senderName}` : "ผู้ส่ง"}</p>
      <div className="mx-auto mt-2 grid max-w-sm grid-cols-3 justify-items-center gap-1 @[284px]:grid-cols-6">
        {EMOJIS.map((e, i) => (
          <button key={e} aria-pressed={sentEmoji === e} disabled={busy || sentEmoji === e} onClick={() => send(e)} className={`grid size-11 place-items-center rounded-full border-2 border-ink text-2xl transition active:scale-90 ${sentEmoji === e ? "bg-pink" : "bg-white"}`} aria-label={`ส่ง${NAMES[i]}`}>
            {e}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="alert-error mt-3">{error}</p>}
      <p role="status" className="sr-only">{busy ? "กำลังส่ง" : sentEmoji ? "ส่งความรู้สึกแล้ว" : ""}</p>
      {sentReply ? (
        <p role="status" className="pop-in mt-4 font-bold">ส่งข้อความขอบคุณแล้ว</p>
      ) : (
        <form className="mt-4 flex items-end gap-2" onSubmit={event => { event.preventDefault(); void send(); }}>
          <label className="min-w-0 flex-1 text-left text-sm">ข้อความขอบคุณ
            <input className="field" maxLength={500} readOnly={busy} value={msg}
              onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
              onChange={e => setMsg(e.target.value)} />
          </label>
          <button className="btn btn-primary shrink-0" disabled={!msg.trim() || busy}>ส่ง</button>
        </form>
      )}
      <LineReplyButton slug={slug} senderName={senderName} moment={moment ?? { kind: "opened" }} message={msg} />
    </div>
  );
  // almost every gift brings this panel out when it has been seen to the end: the moment for the hidden one
  return second ? <div className="space-y-5">{seen && <SecondGift />}{panel}</div> : panel;
}

/** Floating emoji layer used by the reveal pages. */
export function useFloaters() {
  const seq = useRef(0);
  const [floaters, setFloaters] = useState<{ id: number; e: string; x: number }[]>([]);
  const add = (e: string) => {
    const id = ++seq.current;
    setFloaters((f) => [...f, { id, e, x: 10 + ((id * 37) % 80) }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1700);
  };
  const layer = floaters.map((f) => (
    <span key={f.id} className="float-up pointer-events-none absolute bottom-10 text-4xl" style={{ left: `${f.x}%` }}>{f.e}</span>
  ));
  return { add, layer };
}
