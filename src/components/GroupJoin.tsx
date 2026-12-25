"use client";
import { colorName } from "@/lib/colorName";

import Link from "@/components/FeedbackLink";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLineName } from "@/lib/useLineName";
import { FLOWERS, FLOWER_BY_KIND, type FlowerKind } from "@/lib/bouquet";
import { BouquetDoodle, LogoMark } from "./Doodles";
import BoothJoin, { type BoothGroup } from "./booth/BoothJoin";
import CakeJoin from "./cake/CakeJoin";
import DollJoin from "./doll/DollJoin";
import CardJoin from "./card/CardJoin";
import CountdownJoin, { type CountdownGroup } from "./countdown/Join";

interface Group {
  type: string;
  recipient_name: string | null;
  sender_name: string | null;
  closed: boolean;
  contributions: { name: string; flower: { kind: FlowerKind; color: string } }[];
}

export default function GroupJoin({ token }: { token: string }) {
  const [group, setGroup] = useState<Group | null | undefined>(undefined);
  const [name, setName] = useState("");
  useLineName((n) => setName((cur) => cur || n));
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<FlowerKind>("rose");
  const [color, setColor] = useState(FLOWER_BY_KIND.rose.colors[0]);
  const [state, setState] = useState<"idle" | "sending" | "done" | "offline" | "error">("idle");

  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase().rpc("get_group", { p_token: token });
        if (error) throw error;
        if (active) setGroup((data as Group) ?? null);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => { active = false; };
  }, [token, attempt]);

  if (group && group.type === "photobooth") return <BoothJoin token={token} initial={group as unknown as BoothGroup} />;
  if (group && group.type === "countdown") return <CountdownJoin token={token} group={group as unknown as CountdownGroup} />;
  if (group && group.type === "card") return <CardJoin token={token} group={group} />;
  if (group && group.type === "crochet") return <DollJoin token={token} group={group as unknown as Parameters<typeof DollJoin>[0]["group"]} />;
  if (group && group.type === "cake") return <CakeJoin token={token} group={group as unknown as Parameters<typeof CakeJoin>[0]["group"]} />;

  const submit = async () => {
    setState("sending");
    const { data, error } = await supabase().rpc("add_contribution", {
      p_token: token, p_name: name, p_message: message, p_flower: { kind, color },
    });
    setState(error ? "offline" : data ? "done" : "error");
  };

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full min-w-0 max-w-lg [overflow-wrap:anywhere] flex-col gap-5 px-4 py-8">
      <Link href="/" className="flex items-center gap-2 self-center">
        <LogoMark size={28} /><span className="font-display font-bold">presentmellow</span>
      </Link>

      {failed && <div role="alert" className="alert-error">เชื่อมต่อไม่ได้ <button className="btn btn-ghost" onClick={() => { setFailed(false); retry(n => n + 1); }}>ลองอีกครั้ง</button></div>}
      {!failed && group === undefined && <p className="text-center text-ink-soft">กำลังโหลด…</p>}
      {group === null && <h1 className="sticker bg-white p-6 text-center">ไม่พบลิงก์ชวนนี้ อาจถูกปิดไปแล้ว</h1>}

      {group && (
        <>
          <div className="text-center">
            <BouquetDoodle className="mx-auto h-28 w-28" />
            <h1 className="font-display mt-2 text-2xl font-bold">
              {group.sender_name || "เพื่อนของคุณ"} ชวนมาใส่ดอกไม้ในช่อ{group.recipient_name ? `ให้ ${group.recipient_name}` : "นี้"}
            </h1>
            <p className="text-sm text-ink-soft">เลือกดอกไม้ของคุณหนึ่งดอก แล้วเขียนข้อความสั้น ๆ ถึงเขา</p>
          </div>

          {group.contributions.length > 0 && (
            <div className="sticker-sm bg-white p-3 text-sm">
              <b>ใส่แล้ว {group.contributions.length} คน:</b>{" "}
              {group.contributions.map((c, i) => (
                <span key={i} className="mr-2 inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-full border border-ink" style={{ background: c.flower?.color }} />
                  {c.name}
                </span>
              ))}
            </div>
          )}

          {group.closed ? (
            <p className="sticker bg-butter p-5 text-center">ของขวัญชิ้นนี้ส่งถึงผู้รับแล้ว ใส่ดอกไม้เพิ่มไม่ได้แล้วนะ</p>
          ) : state === "done" ? (
            <div className="sticker pop-in bg-mint p-6 text-center">
              <h2 className="font-display text-2xl font-bold">ใส่ดอกไม้แล้ว!</h2>
              <p className="mt-1 text-sm">{group.recipient_name || "ผู้รับ"}จะเห็นดอกไม้และข้อความของคุณตอนเปิดของขวัญ</p>
              <Link href="/bouquet" className="btn btn-ghost mt-4">ทำช่อของคุณเองบ้าง</Link>
            </div>
          ) : (
            <div className="sticker space-y-4 bg-white p-4">
              <label className="block text-sm font-semibold">ชื่อของคุณ
                <input className="field mt-1" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น มายด์" />
              </label>
              <div>
                <p className="mb-2 text-sm font-semibold">เลือกดอกไม้</p>
                <div className="flex flex-wrap gap-2">
                  {FLOWERS.filter((f) => f.group === "main" || f.group === "filler").map((f) => (
                    <button key={f.kind} className="chip px-2 text-sm" aria-pressed={kind === f.kind} onClick={() => { setKind(f.kind); setColor(f.colors[0]); }}>
                      {f.th}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-ink-soft">{FLOWER_BY_KIND[kind].th}: {FLOWER_BY_KIND[kind].meaning}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {FLOWER_BY_KIND[kind].colors.map((c) => (
                    <button key={c} aria-label={`สี${colorName(c)}`} aria-pressed={color === c} className="swatch" style={{ background: c }} onClick={() => setColor(c)} />
                  ))}
                </div>
              </div>
              <label className="block text-sm font-semibold">ข้อความถึง{group.recipient_name || "เขา"}
                <textarea className="field mt-1 min-h-24" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
              </label>
              {state === "offline" && <p role="alert" className="alert-error">เชื่อมต่อไม่ได้ ตรวจสถานะก่อนลองส่งอีกครั้ง</p>}
              {state === "error" && <p role="alert" className="alert-error text-sm">ส่งไม่สำเร็จ ลิงก์อาจปิดแล้วหรือคนใส่ครบแล้ว</p>}
              <button className="btn btn-primary w-full" disabled={!name.trim() || state === "sending"} onClick={submit}>
                {state === "sending" ? "กำลังใส่…" : "ใส่ดอกไม้ของฉัน"}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
