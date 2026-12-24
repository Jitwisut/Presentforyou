"use client";

import Link from "@/components/FeedbackLink";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLineName } from "@/lib/useLineName";
import { CARD_FONTS, PEN_COLORS, type Signature } from "@/lib/card";
import { LetterDoodle, LogoMark } from "../Doodles";

interface Group {
  recipient_name: string | null;
  sender_name: string | null;
  closed: boolean;
  contributions: { name: string }[];
}

/** A friend signs the card with a short wish (name + text + font + colour, well under the 2000-byte cap). */
export default function CardJoin({ token, group }: { token: string; group: Group }) {
  const [name, setName] = useState("");
  useLineName((n) => setName((cur) => cur || n));
  const [message, setMessage] = useState("");
  const [font, setFont] = useState<Signature["font"]>("mali");
  const [color, setColor] = useState(PEN_COLORS[0]);
  const [state, setState] = useState<"idle" | "sending" | "done" | "offline" | "error">("idle");
  const who = group.recipient_name || "เจ้าของการ์ด";
  const ok = name.trim() && message.trim();

  const submit = async () => {
    setState("sending");
    const sign: Signature = { kind: "sign", color, font };
    const { data, error } = await supabase().rpc("add_contribution", { p_token: token, p_name: name.trim(), p_message: message.trim(), p_flower: sign });
    setState(error ? "offline" : data ? "done" : "error");
  };

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full min-w-0 max-w-lg [overflow-wrap:anywhere] flex-col gap-5 px-4 py-8">
      <Link href="/" className="flex items-center gap-2 self-center">
        <LogoMark size={28} /><span className="font-display font-bold">presentmellow</span>
      </Link>
      <div className="text-center">
        <LetterDoodle className="mx-auto h-28 w-28" />
        <h1 className="font-display mt-2 text-2xl font-bold">{group.sender_name || "เพื่อนของคุณ"} ชวนมาเซ็นการ์ดให้ {who}</h1>
        <p className="text-sm text-ink-soft">เขียนคำอวยพรสั้น ๆ แล้ว{who}จะเห็นลายเซ็นของคุณใต้การ์ด</p>
      </div>
      {group.contributions.length > 0 && (
        <div className="sticker-sm bg-white p-3 text-sm">
          <b>เซ็นแล้ว {group.contributions.length} คน:</b> {group.contributions.map((c) => c.name).join(", ")}
        </div>
      )}
      {group.closed ? (
        <p className="sticker bg-butter p-5 text-center">การ์ดส่งถึง{who}แล้ว เซ็นเพิ่มไม่ได้แล้วนะ</p>
      ) : state === "done" ? (
        <div className="sticker pop-in bg-mint p-6 text-center">
          <h2 className="font-display text-2xl font-bold">เซ็นการ์ดแล้ว!</h2>
          <p className="mt-1 text-sm">ลายเซ็นของคุณจะอยู่ใต้การ์ดที่{who}เปิดดู</p>
          <Link href="/card" className="btn btn-primary mt-4">ทำการ์ดของตัวเอง</Link>
        </div>
      ) : (
        <section className="sticker space-y-4 bg-white p-5">
          <label className="block font-bold">ชื่อของคุณ
            <input className="field mt-1" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block font-bold">คำอวยพร
            <textarea className="field mt-1 block w-full font-normal" rows={4} maxLength={300} value={message} style={{ color }} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            {CARD_FONTS.map((f) => (
              <button key={f.id} type="button" className="chip text-sm" aria-pressed={font === f.id} style={{ fontFamily: `var(${f.cssVar})` }} onClick={() => setFont(f.id)}>{f.label}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="สีปากกา">
            {PEN_COLORS.map((c) => (
              <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => setColor(c)} className="size-9 rounded-full border-2 border-ink aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-lilac-deep" style={{ background: c }} />
            ))}
          </div>
          <button className="btn btn-primary w-full" disabled={!ok || state === "sending"} onClick={submit}>{state === "sending" ? "กำลังส่ง…" : "เซ็นการ์ด"}</button>
          {state === "offline" && <p role="alert" className="alert-error">ยังยืนยันผลไม่ได้ ตรวจการเชื่อมต่อและรายการที่ส่งก่อนลองใหม่</p>}
          {state === "error" && <p role="alert" className="alert-error">เซ็นไม่สำเร็จ ลิงก์อาจปิดไปแล้ว ลองใหม่อีกครั้งนะ</p>}
        </section>
      )}
    </main>
  );
}
