"use client";
import { colorName } from "@/lib/colorName";

import Link from "@/components/FeedbackLink";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLineName } from "@/lib/useLineName";
import { FRIEND_CANDLE_COLORS, type CandleGift } from "@/lib/cake";
import { CakeDoodle, LogoMark } from "../Doodles";

interface Group {
  recipient_name: string | null;
  sender_name: string | null;
  closed: boolean;
  contributions: { name: string; flower: Partial<CandleGift> }[];
}

/** A friend plants one candle with a wish; the recipient reads it after blowing the candles out. */
export default function CakeJoin({ token, group }: { token: string; group: Group }) {
  const [name, setName] = useState("");
  useLineName((n) => setName((cur) => cur || n));
  const [wish, setWish] = useState("");
  const [color, setColor] = useState(FRIEND_CANDLE_COLORS[0]);
  const [style, setStyle] = useState<CandleGift["style"]>("stick");
  const [state, setState] = useState<"idle" | "sending" | "done" | "offline" | "error">("idle");
  const who = group.recipient_name || "เจ้าของวันเกิด";

  const submit = async () => {
    setState("sending");
    const flower: CandleGift = { kind: "candle", color, style };
    const { data, error } = await supabase().rpc("add_contribution", { p_token: token, p_name: name, p_message: wish, p_flower: flower });
    setState(error ? "offline" : data ? "done" : "error");
  };

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full min-w-0 max-w-lg [overflow-wrap:anywhere] flex-col gap-5 px-4 py-8">
      <Link href="/" className="flex items-center gap-2 self-center">
        <LogoMark size={28} /><span className="font-display font-bold">presentmellow</span>
      </Link>
      <div className="text-center">
        <CakeDoodle className="mx-auto h-28 w-28" />
        <h1 className="font-display mt-2 text-2xl font-bold">{group.sender_name || "เพื่อนของคุณ"} ชวนมาปักเทียนบนเค้กให้ {who}</h1>
        <p className="text-sm text-ink-soft">ปักเทียน 1 เล่ม พร้อมคำอวยพร {who}จะได้อ่านหลังเป่าเทียน</p>
      </div>

      {group.contributions.length > 0 && (
        <div className="sticker-sm bg-white p-3 text-sm">
          <b>ปักแล้ว {group.contributions.length} เล่ม:</b>{" "}
          {group.contributions.map((c, i) => (
            <span key={i} className="mr-2 inline-flex items-center gap-1">
              <span className="inline-block h-3.5 w-1.5 rounded-full border border-ink" style={{ background: c.flower?.color }} />
              {c.name}
            </span>
          ))}
        </div>
      )}

      {group.closed ? (
        <p className="sticker bg-butter p-5 text-center">เค้กส่งถึง{who}แล้ว ปักเทียนเพิ่มไม่ได้แล้วนะ</p>
      ) : state === "done" ? (
        <div className="sticker pop-in bg-mint p-6 text-center">
          <h2 className="font-display text-2xl font-bold">ปักเทียนแล้ว!</h2>
          <p className="mt-1 text-sm">{who}จะเห็นเทียนของคุณบนเค้ก และอ่านคำอวยพรหลังเป่าเทียน</p>
          <Link href="/cake" className="btn btn-ghost mt-4">แต่งเค้กของคุณเองบ้าง</Link>
        </div>
      ) : (
        <div className="sticker space-y-4 bg-white p-4">
          <label className="block text-sm font-semibold">ชื่อของคุณ
            <input className="field mt-1" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น มายด์" />
          </label>
          <div>
            <p className="mb-2 text-sm font-semibold">เทียนของคุณ</p>
            <div className="flex items-end gap-4">
              <div className="flex gap-2">
                <button className="chip text-sm" aria-pressed={style === "stick"} onClick={() => setStyle("stick")}>แท่งเล็ก</button>
                <button className="chip text-sm" aria-pressed={style === "spiral"} onClick={() => setStyle("spiral")}>เกลียว</button>
              </div>
              <span aria-hidden className="relative ml-auto h-16 w-4 rounded-full border-2 border-ink" style={{ background: style === "stick" ? `repeating-linear-gradient(45deg, white 0 6px, ${color} 6px 12px)` : color }}>
                <span className="absolute -top-5 left-1/2 h-4 w-3 -translate-x-1/2 rounded-full bg-[#FFB347] shadow-[0_0_12px_#FFD27A]" />
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {FRIEND_CANDLE_COLORS.map((c) => (
                <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={color === c} className="swatch" style={{ background: c }} onClick={() => setColor(c)} />
              ))}
            </div>
          </div>
          <label className="block text-sm font-semibold">คำอวยพรถึง{who}
            <textarea className="field mt-1 min-h-24" maxLength={500} value={wish} onChange={(e) => setWish(e.target.value)} placeholder="ขอให้…" />
          </label>
          {state === "offline" && <p role="alert" className="alert-error">ยังยืนยันผลไม่ได้ ตรวจการเชื่อมต่อและรายการที่ส่งก่อนลองใหม่</p>}
          {state === "error" && <p role="alert" className="alert-error text-sm">ปักไม่สำเร็จ ลิงก์อาจปิดแล้วหรือเทียนเต็มแล้ว</p>}
          <button className="btn btn-primary w-full" disabled={!name.trim() || state === "sending"} onClick={submit}>
            {state === "sending" ? "กำลังปัก…" : "ปักเทียนของฉัน"}
          </button>
        </div>
      )}
    </main>
  );
}
