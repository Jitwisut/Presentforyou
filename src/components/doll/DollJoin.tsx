"use client";
import { colorName } from "@/lib/colorName";
import Image from "next/image";

import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLineName } from "@/lib/useLineName";
import { FREE_ANIMALS, ANIMAL_BY_ID, HEADS, MINI_HATS, YARN, miniDoc, normalizeFriend, type AnimalId, type DollFriend, type HeadKind } from "@/lib/doll";
import { BearDoodle, LogoMark } from "../Doodles";

const DollScene = dynamic(() => import("./DollScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-ink-soft">กำลังม้วนไหมพรม…</div>,
});

interface Group {
  recipient_name: string | null;
  sender_name: string | null;
  closed: boolean;
  contributions: { name: string; flower: unknown }[];
}

/** A friend adds one small doll (animal + yarn colour + hat) with a message; it sits next to the main doll. */
export default function DollJoin({ token, group }: { token: string; group: Group }) {
  const [name, setName] = useState("");
  useLineName((n) => setName((cur) => cur || n));
  const [message, setMessage] = useState("");
  const [animal, setAnimal] = useState<AnimalId>("bunny");
  const [color, setColor] = useState(ANIMAL_BY_ID.bunny.color);
  const [hat, setHat] = useState<HeadKind>("none");
  const [state, setState] = useState<"idle" | "sending" | "done" | "offline" | "error">("idle");
  const who = group.recipient_name || "เขา";
  const friend: DollFriend = useMemo(() => ({ kind: "doll", animal, color, accent: ANIMAL_BY_ID[animal].accent, hat }), [animal, color, hat]);
  const preview = useMemo(() => ({ ...miniDoc(friend), background: "#FFF8EE" }), [friend]);
  const others = group.contributions.flatMap((c) => {
    const f = normalizeFriend(c.flower);
    return f ? [{ name: c.name, f }] : [];
  });

  const submit = async () => {
    setState("sending");
    const { data, error } = await supabase().rpc("add_contribution", { p_token: token, p_name: name, p_message: message, p_flower: friend });
    setState(error ? "offline" : data ? "done" : "error");
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full min-w-0 max-w-lg [overflow-wrap:anywhere] flex-col gap-5 px-4 py-8">
      <Link href="/" className="flex items-center gap-2 self-center">
        <LogoMark size={28} /><span className="font-display font-bold">presentmellow</span>
      </Link>
      <div className="text-center">
        <BearDoodle className="mx-auto h-28 w-28" />
        <h1 className="font-display mt-2 text-2xl font-bold">{group.sender_name || "เพื่อนของคุณ"} ชวนมาถักตุ๊กตาจิ๋วให้ {who}</h1>
        <p className="text-sm text-ink-soft">ตุ๊กตาตัวเล็กของคุณจะไปนั่งข้าง ๆ ตุ๊กตาตัวหลัก พร้อมข้อความของคุณ</p>
      </div>

      {others.length > 0 && (
        <div className="sticker-sm bg-white p-3 text-sm">
          <b>มาร่วมแล้ว {others.length} ตัว:</b>{" "}
          {others.map((o, i) => (
            <span key={i} className="mr-2 inline-flex items-center gap-1">{ANIMAL_BY_ID[o.f.animal].th} {o.name}</span>
          ))}
        </div>
      )}

      {group.closed ? (
        <p className="sticker bg-butter p-5 text-center">ตุ๊กตาส่งถึง{who}แล้ว ร่วมเพิ่มไม่ได้แล้วนะ</p>
      ) : state === "done" ? (
        <div className="sticker pop-in bg-mint p-6 text-center">
          <h2 className="font-display text-2xl font-bold">ส่ง{ANIMAL_BY_ID[animal].th}จิ๋วแล้ว</h2>
          <p className="mt-1 text-sm">{who}จะเห็นตุ๊กตาของคุณนั่งอยู่ข้างตัวหลัก และอ่านข้อความของคุณได้</p>
          <Link href="/crochet" className="btn btn-ghost mt-4">ถักตุ๊กตาของคุณเองบ้าง</Link>
        </div>
      ) : (
        <div className="sticker space-y-4 bg-white p-4">
          <div className="h-56 overflow-hidden rounded-2xl border-2 border-ink" style={{ background: preview.background }}>
            <DollScene doc={preview} autoRotate className="h-full w-full" />
          </div>
          <label className="block text-sm font-semibold">ชื่อของคุณ
            <input className="field mt-1" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น มายด์" />
          </label>
          <div>
            <p className="mb-2 text-sm font-semibold">ตัวอะไรดี</p>
            <div className="grid grid-cols-5 gap-2">
              {FREE_ANIMALS.map((a) => (
                <button key={a.id} className={`sticker-sm flex flex-col items-center px-1 py-1.5 text-xs font-bold ${animal === a.id ? "bg-pink" : "bg-white"}`} onClick={() => { setAnimal(a.id); setColor(a.color); }}>
                  <Image src={`/dolls/${a.id}.webp`} width={56} height={56} alt="" unoptimized />{a.th}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">สีไหมพรม</p>
            <div className="flex flex-wrap gap-2.5">
              {YARN.map((c) => (
                <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={color === c} className="swatch" style={{ background: c }} onClick={() => setColor(c)} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">ใส่อะไรบนหัว</p>
            <div className="flex flex-wrap gap-2">
              {MINI_HATS.map((h) => {
                const it = HEADS.find((x) => x.id === h)!;
                return <button key={h} className="chip text-sm" aria-pressed={hat === h} onClick={() => setHat(h)}>{it.th}</button>;
              })}
            </div>
          </div>
          <label className="block text-sm font-semibold">ข้อความถึง{who}
            <textarea className="field mt-1 min-h-24" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="เขียนอะไรดี…" />
          </label>
          {state === "offline" && <p role="alert">ยังยืนยันผลไม่ได้ ตรวจการเชื่อมต่อและรายการที่ส่งก่อนลองใหม่</p>}
          {state === "error" && <p role="alert" className="text-sm text-ink">ส่งไม่สำเร็จ ลิงก์อาจปิดแล้วหรือที่นั่งเต็มแล้ว</p>}
          <button className="btn btn-primary w-full" disabled={!name.trim() || state === "sending"} onClick={submit}>
            {state === "sending" ? "กำลังส่ง…" : "ส่งตุ๊กตาจิ๋วของฉัน"}
          </button>
        </div>
      )}
    </main>
  );
}
