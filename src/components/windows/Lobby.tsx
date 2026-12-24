"use client";
import { useEffect, useId, useState } from "react";
import QRCode from "qrcode";
import { CITY_MAX, cleanCity, TEXT } from "@/lib/windows";
import { readCity, saveCity } from "@/lib/windowsStore";

interface Props {
  room: string; host: boolean; partner: boolean; game: number; mine: boolean; theirs: boolean;
  /** what this seat said it is in, once it is ready */
  city: string;
  onReady: (city: string) => void;
}

/** Before the game: ask the other one over, then both say they are ready. */
export default function Lobby({ room, host, partner, game, mine, theirs, city, onReady }: Props) {
  const [typed, setTyped] = useState(readCity);
  const hint = useId();
  if (!partner) return host ? <Invite room={room} /> : <div role="status" className="sticker bg-white p-6 text-center"><h1>{TEXT.gone}</h1></div>;
  return (
    <form className="sticker space-y-4 bg-white p-5 text-center" onSubmit={(e) => {
      e.preventDefault();
      if (mine) return;
      saveCity(typed);
      onReady(cleanCity(typed));
    }}>
      <h1 className="font-display text-2xl font-bold">{game > 1 ? "เล่นกันอีกสักรอบ" : "อยู่ในห้องครบสองคนแล้ว"}</h1>
      <p id={hint} className="text-ink-soft">โทรหากันก่อนนะ เกมนี้ใช้เสียงคุยกัน<br />และห้ามแอบดูจอกัน</p>
      <label className="block text-left font-bold">{TEXT.city}
        <input className="field mt-1 font-normal" maxLength={CITY_MAX} readOnly={mine} value={mine ? city : typed} aria-describedby={hint} autoComplete="off" enterKeyHint="done" onChange={(e) => setTyped(e.target.value)}
          // ready cannot be taken back, so the keyboard's "done" only closes the keyboard
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
      </label>
      <button type="submit" className="btn btn-primary w-full py-3 text-lg" disabled={mine} aria-busy={mine}>{mine ? "รออีกคนกดพร้อม…" : TEXT.ready}</button>
      <p role="status" className="min-h-6 text-sm font-bold">{theirs && !mine ? TEXT.otherReady : ""}</p>
    </form>
  );
}

function Invite({ room }: { room: string }) {
  const link = `${window.location.origin}/windows/${room}`;
  const [qr, setQr] = useState<string | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(link, { margin: 1, width: 320, color: { dark: "#3B2F4A", light: "#FFFFFF" } }).then((url) => { if (alive) setQr(url); }).catch(() => {});
    return () => { alive = false; };
  }, [link]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote("คัดลอกลิงก์แล้ว");
    } catch {
      setNote("กดค้างที่ลิงก์เพื่อคัดลอก");
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ url: link, text: "มาเล่นด้วยกันหน่อย" });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  };
  return (
    <section className="sticker space-y-4 bg-white p-5 text-center">
      <h1 className="font-display text-2xl font-bold">{TEXT.invite}</h1>
      <p className="text-ink-soft">ส่งลิงก์นี้ให้คนที่จะเล่นด้วย แล้วเปิดหน้านี้ค้างไว้</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt="QR เข้าห้อง" className="mx-auto w-40 rounded-xl border-2 border-ink" />}
      <button type="button" className="block min-h-11 w-full select-text break-all text-sm underline" aria-label={`คัดลอกลิงก์ ${link}`} onClick={copy}>{link}</button>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-primary" onClick={share}>ส่งลิงก์</button>
        <button className="btn btn-ghost" onClick={copy}>คัดลอก</button>
      </div>
      <p role="status" className="min-h-6 text-sm">{note || "กำลังรออีกคน…"}</p>
    </section>
  );
}
