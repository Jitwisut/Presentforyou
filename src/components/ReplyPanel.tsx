"use client";

import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const EMOJIS = ["❤️", "🥹", "😍", "🌷", "🙏", "🎉"];

/** Recipient → sender: emoji reactions (with floating animation) and a thank-you note. */
export default function ReplyPanel({ slug, senderName, onFloat }: { slug: string; senderName: string | null; onFloat?: (emoji: string) => void }) {
  const [msg, setMsg] = useState("");
  const [sentReply, setSentReply] = useState(false);
  const [sentEmoji, setSentEmoji] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastSent = useRef<string | null>(null);

  const react = async (e: string) => {
    onFloat?.(e);
    setSentEmoji(e);
    if (lastSent.current !== e) {
      lastSent.current = e;
      await supabase().rpc("reply_to_gift", { p_slug: slug, p_emoji: e, p_message: "" });
    }
  };

  const reply = async () => {
    if (!msg.trim()) return;
    setBusy(true);
    const { data } = await supabase().rpc("reply_to_gift", { p_slug: slug, p_emoji: "", p_message: msg });
    setBusy(false);
    if (data) setSentReply(true);
  };

  return (
    <div className="sticker bg-white p-4 text-center">
      <p className="text-sm text-ink-soft">กดส่งความรู้สึกกลับไปหา{senderName ? ` ${senderName}` : "ผู้ส่ง"}</p>
      <div className="mt-2 flex justify-center gap-2">
        {EMOJIS.map((e) => (
          <button key={e} onClick={() => react(e)} className={`grid h-12 w-12 place-items-center rounded-full border-2 border-ink text-2xl transition active:scale-90 ${sentEmoji === e ? "bg-pink" : "bg-white"}`} aria-label={`ส่ง ${e}`}>
            {e}
          </button>
        ))}
      </div>
      {sentReply ? (
        <p className="pop-in mt-4 font-bold">ส่งข้อความขอบคุณแล้ว 💌</p>
      ) : (
        <div className="mt-4 flex gap-2">
          <input className="field" maxLength={500} placeholder="เขียนขอบคุณกลับไป…" value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && reply()} />
          <button className="btn btn-primary shrink-0" disabled={!msg.trim() || busy} onClick={reply}>ส่ง</button>
        </div>
      )}
    </div>
  );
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
