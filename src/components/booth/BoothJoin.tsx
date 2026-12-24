"use client";
// Friend side of a co-shoot: pick an empty slot, shoot (alone, or in sync with the room), drop the photo in.
import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { supabase, uploadMedia } from "@/lib/supabase";
import { useLineName } from "@/lib/useLineName";
import { BOOTH_BY_ID, LAYOUT_BY_ID, type BoothId, type FilterId, type LayoutId } from "@/lib/strip";
import { useBoothRoom } from "@/lib/boothRoom";
import { resizeImage } from "@/lib/media";
import { LogoMark } from "../Doodles";

const Camera = dynamic(() => import("./Camera"), { ssr: false });

export interface BoothGroup {
  recipient_name: string | null;
  sender_name: string | null;
  closed: boolean;
  booth: { booth: BoothId; layout: LayoutId; filter: FilterId; slots: number; owner_filled: number[] };
  contributions: { name: string; flower: { slot: number } }[];
}

export default function BoothJoin({ token, initial }: { token: string; initial: BoothGroup }) {
  const [group, setGroup] = useState(initial);
  const [name, setName] = useState("");
  useLineName((n) => setName((cur) => cur || n));
  const [slot, setSlot] = useState<number | null>(null);
  const [mode, setMode] = useState<"solo" | "live">("solo");
  const [shooting, setShooting] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [retryPhoto, setRetryPhoto] = useState<Blob | null>(null);
  const uploaded = useRef<{ blob: Blob; url: string } | null>(null);
  const sending = useRef(false);
  const [err, setErr] = useState("");
  const b = group.booth;
  const L = LAYOUT_BY_ID[b.layout] ?? LAYOUT_BY_ID.strip4;
  const booth = BOOTH_BY_ID[b.booth] ?? BOOTH_BY_ID.candy;

  const taken = new Map<number, string>();
  b.owner_filled.forEach((i) => taken.set(i, group.sender_name || "เจ้าของ"));
  group.contributions.forEach((c) => taken.set(Number(c.flower.slot), c.name));

  const refresh = useCallback(async () => {
    const { data } = await supabase().rpc("get_group", { p_token: token });
    if (data) setGroup(data as BoothGroup);
  }, [token]);

  const room = useBoothRoom(token, { name, slot, host: false }, mode === "live" && state !== "done");


  const submit = async (blob: Blob) => {
    if (slot === null || taken.has(slot) || sending.current) return;
    sending.current = true;
    setRetryPhoto(blob);
    setState("sending");
    setErr("");
    try {
      const url = uploaded.current?.blob === blob ? uploaded.current.url : await uploadMedia(blob, "jpg");
      uploaded.current = { blob, url };
      const { data } = await supabase().rpc("claim_slot", { p_token: token, p_name: name, p_slot: slot, p_photo: url, p_message: "" });
      if (data === "ok") {
        uploaded.current = null;
        setRetryPhoto(null);
        setState("done");
        setShooting(false);
      } else {
        setState("error");
        if (data === "taken") setSlot(null);
        setErr(data === "taken" ? "ช่องนี้มีคนถ่ายไปแล้ว เลือกช่องอื่นนะ" : data === "closed" ? "ของขวัญนี้ส่งไปแล้ว" : "ส่งรูปไม่สำเร็จ");
        setShooting(false);
        refresh();
      }
    } catch {
      setState("error");
      setErr("อัปโหลดรูปไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      sending.current = false;
      room.clearStart();
    }
  };

  const s = 150 / Math.max(L.W, L.H);
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full min-w-0 max-w-lg [overflow-wrap:anywhere] flex-col gap-5 px-4 py-8">
      <Link href="/" className="flex items-center gap-2 self-center"><LogoMark size={28} /><span className="font-display font-bold">presentmellow</span></Link>
      <div className="text-center">
        <p className="text-sm text-ink-soft">{booth.th}</p>
        <h1 className="font-display text-2xl font-bold">
          {group.sender_name || "เพื่อนของคุณ"} ชวนมาถ่ายรูปด้วยกัน{group.recipient_name ? ` ให้ ${group.recipient_name}` : ""}
        </h1>
      </div>

      {group.closed ? (
        <p className="sticker bg-butter p-5 text-center">แถบรูปนี้ส่งถึงผู้รับแล้ว ถ่ายเพิ่มไม่ได้แล้วนะ</p>
      ) : state === "done" ? (
        <div className="sticker pop-in bg-mint p-6 text-center">
          <h2 className="font-display text-2xl font-bold">ใส่รูปแล้ว!</h2>
          <p className="mt-1 text-sm">รูปของคุณจะอยู่ในช่อง {Number(slot) + 1} ของแถบ</p>
          <Link href="/photobooth" className="btn btn-ghost mt-4">ถ่ายแถบรูปของคุณเองบ้าง</Link>
        </div>
      ) : (
        <div inert={state === "sending"} className="sticker space-y-4 bg-white p-4">
          <label className="block text-sm font-semibold">ชื่อของคุณ
            <input className="field mt-1" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น มายด์" />
          </label>

          <div>
            <p className="mb-2 text-sm font-semibold">เลือกช่องของคุณ</p>
            <div className="flex items-start gap-4">
              <svg width={L.W * s} height={L.H * s} className="shrink-0 rounded border-2 border-ink bg-paper">
                {L.slots.map((sl, i) => {
                  const who = taken.get(i);
                  return (
                    <g key={i} onClick={() => !who && setSlot(i)} className={who ? "" : "cursor-pointer"}>
                      <rect x={sl.x * s} y={sl.y * s} width={sl.w * s} height={sl.h * s} rx={3}
                        fill={slot === i ? "#F48FB1" : who ? "#D9D3E0" : "#FFFFFF"} stroke="#3B2F4A" strokeWidth={1.5}
                        transform={`rotate(${sl.rot ?? 0} ${(sl.x + sl.w / 2) * s} ${(sl.y + sl.h / 2) * s})`} />
                      <text x={(sl.x + sl.w / 2) * s} y={(sl.y + sl.h / 2) * s + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill="#3B2F4A">{i + 1}</text>
                    </g>
                  );
                })}
              </svg>
              <ul className="space-y-1 text-sm">
                {L.slots.map((_, i) => (
                  <li key={i}>
                    <button className="chip w-full text-left text-xs" disabled={taken.has(i)} aria-pressed={slot === i} onClick={() => setSlot(i)}>
                      ช่อง {i + 1}: {taken.get(i) ?? "ว่าง"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-full border-2 border-ink bg-white p-1 text-sm">
            <button className={`rounded-full py-1.5 font-bold ${mode === "solo" ? "bg-ink text-white" : ""}`} onClick={() => setMode("solo")}>ถ่ายเองตอนนี้</button>
            <button className={`rounded-full py-1.5 font-bold ${mode === "live" ? "bg-ink text-white" : ""}`} onClick={() => setMode("live")}>ถ่ายพร้อมกัน</button>
          </div>

          {mode === "live" && (
            <div className="rounded-2xl bg-lilac/60 p-3 text-sm">
              {room.connected ? (
                <>
                  <p className="font-bold">อยู่ในห้องแล้ว {room.members.length} คน</p>
                  <p className="text-ink-soft">{room.members.map((m) => `${m.name}${m.host ? " (เจ้าของ)" : ""}${m.slot !== null ? ` · ช่อง ${m.slot + 1}` : ""}`).join(" · ")}</p>
                  <p className="mt-1">เปิดกล้องรอไว้ เมื่อเจ้าของตู้กดเริ่ม ทุกคนจะนับ 3-2-1 แล้วถ่ายพร้อมกัน</p>
                </>
              ) : (
                <p>กำลังเข้าห้อง…</p>
              )}
            </div>
          )}

          {retryPhoto && state === "error" && <button className="btn btn-ghost" disabled={slot === null || taken.has(slot) || !name.trim()} onClick={() => submit(retryPhoto)}>ส่งรูปเดิมไปช่องที่เลือก</button>}
          {shooting || (mode === "live" && slot !== null && name.trim()) ? (
            <Camera
              filter={b.filter}
              aspect={slot !== null ? L.slots[slot].w / L.slots[slot].h : 1}
              shots={1}
              label={slot !== null ? `ช่อง ${slot + 1}` : undefined}
              syncedStartAt={mode === "live" ? room.startAt : null}
              onShot={submit}
              onClose={() => setShooting(false)}
            />
          ) : (
            mode === "solo" && (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-primary" disabled={slot === null || !name.trim()} onClick={() => setShooting(true)}>เปิดกล้อง</button>
                <label className={`has-focus-visible:outline-2 has-focus-visible:outline-offset-2 btn btn-ghost ${slot === null || !name.trim() ? "pointer-events-none opacity-45" : "cursor-pointer"}`}>
                  เลือกรูป
                  <input type="file" accept="image/*" className="sr-only" disabled={slot === null || !name.trim()} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { await submit(await resizeImage(f, 1400)); } catch { setErr("เปิดรูปไม่ได้ กรุณาเลือกรูปอื่น"); } }} />
                </label>
              </div>
            )
          )}
          {(slot === null || !name.trim()) && <p className="text-center text-xs text-ink-soft">ใส่ชื่อและเลือกช่องก่อนนะ</p>}

          {err && <p role="alert" className="alert-error text-sm">{err}</p>}
        </div>
      )}
      {state === "sending" && <p role="status" className="text-center text-sm">กำลังส่งรูป…</p>}
    </main>
  );
}
