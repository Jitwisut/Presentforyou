"use client";
import Link from "@/components/FeedbackLink";
import { useState } from "react";
import { LogoMark } from "../Doodles";
import FireworkPicker from "./Pickers";
import { supabase } from "@/lib/supabase";
import { useLineName } from "@/lib/useLineName";
import { WISH_MAX, colors, countdownScenes, thaiTime } from "@/lib/countdown";
import { choice } from "@/lib/ornaments";

export interface CountdownGroup {
  sender_name: string | null;
  closed: boolean;
  countdown: { slug: string; title: string | null; scene: number; unlock_at: string } | null;
  contributions: { name: string }[];
}

/** A friend writes a wish, picks its firework, and goes on to the waiting room. */
export default function CountdownJoin({ token, group }: { token: string; group: CountdownGroup }) {
  const [name, setName] = useState("");
  useLineName((n) => setName((cur) => cur || n));
  const [message, setMessage] = useState("");
  const [shape, setShape] = useState(() => group.contributions.length % 4);
  const [color, setColor] = useState(() => (group.contributions.length + 1) % colors.length);
  const [state, setState] = useState<"idle" | "sending" | "done" | "offline" | "error">("idle");
  const room = group.countdown;
  const host = group.sender_name || "เพื่อนของคุณ";
  const enter = room && <Link href={`/g/${room.slug}`} className="btn btn-primary w-full">{group.closed ? "เข้าไปดูพลุ" : "เข้าห้องรอ"}</Link>;

  const submit = async () => {
    setState("sending");
    try {
      const { data, error } = await supabase().rpc("add_contribution", {
        p_token: token, p_name: name.trim(), p_message: message.trim(), p_flower: { kind: "firework", shape, color },
      });
      setState(error ? "offline" : data ? "done" : "error");
    } catch {
      setState("offline");
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full min-w-0 max-w-lg flex-col gap-5 px-4 py-8 [overflow-wrap:anywhere]">
      <Link href="/" className="flex items-center gap-2 self-center"><LogoMark size={28} /><span className="font-display font-bold">presentmellow</span></Link>
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold">{host} ชวนมา{room?.title || "นับถอยหลังด้วยกัน"}</h1>
        {room && <p className="mt-1 text-sm">{thaiTime(room.unlock_at)}</p>}
      </div>
      {!room ? (
        <p className="sticker bg-butter p-5 text-center">ห้องนี้ยังไม่เปิด ลองถาม{host}อีกครั้งนะ</p>
      ) : group.closed ? (
        <div className="sticker space-y-3 bg-butter p-5 text-center"><p>ถึงเวลาแล้ว เขียนเพิ่มไม่ได้ แต่เข้าไปดูพลุของทุกคนได้</p>{enter}</div>
      ) : state === "done" ? (
        <div className="sticker pop-in space-y-3 bg-mint p-6 text-center" role="status">
          <h2 className="font-display text-2xl font-bold">พลุของคุณพร้อมแล้ว</h2>
          <p>คำอวยพรจะระเบิดเป็นพลุตอนถึงเวลา เก็บลิงก์นี้ไว้แล้วกลับมาก่อนเวลาเล็กน้อย</p>
          {enter}
        </div>
      ) : (
        <>
          <section className="sticker space-y-4 bg-white p-5">
            <label className="block font-bold">ชื่อของคุณ
              <input className="field mt-1 font-normal" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block font-bold">คำอวยพร
              <textarea className="field mt-1 block font-normal" rows={3} maxLength={WISH_MAX} value={message} onChange={(e) => setMessage(e.target.value)} />
              <span className="text-xs font-normal text-ink-soft">{message.length}/{WISH_MAX} · ทุกคนในห้องจะเห็นตอนถึงเวลา</span>
            </label>
            <FireworkPicker shape={shape} color={color} scene={choice(room.scene, countdownScenes.length)} onShape={setShape} onColor={setColor} />
            <button className="btn btn-primary w-full" disabled={!name.trim() || !message.trim() || state === "sending"} onClick={submit}>{state === "sending" ? "กำลังส่ง…" : "ฝากพลุไว้ในห้อง"}</button>
            {state === "offline" && <p role="alert" className="alert-error">ยังยืนยันผลไม่ได้ เข้าห้องรอเพื่อดูว่ามีชื่อคุณแล้วหรือยัง ก่อนส่งซ้ำ</p>}
            {state === "error" && <p role="alert" className="alert-error">ฝากพลุไม่สำเร็จ ห้องอาจเต็ม 40 คนหรือถึงเวลาแล้ว</p>}
          </section>
          <Link href={`/g/${room.slug}`} className="min-h-11 text-center text-sm underline">เข้าห้องรอโดยไม่เขียน</Link>
        </>
      )}
    </main>
  );
}
