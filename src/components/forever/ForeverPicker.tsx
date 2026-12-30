"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { BOXES, EFFECTS, ITEMS, SEAL_MAX, changeExtras, hasExtras, useForever, type Extras } from "@/lib/forever";
import type { GiftType } from "@/lib/gifts";
import GiftBox from "./GiftBox";
import SecondPicker from "./SecondPicker";

const ExtrasPreview = dynamic(() => import("./ExtrasPreview"), { ssr: false });
const EFFECT_ICON: Record<(typeof EFFECTS)[number]["id"], string> = { petals: "🌹", stars: "⭐", snow: "❄️", hearts: "💗", bubbles: "🫧" };

/** "กล่องริบบิ้นกุหลาบ · ดาวทอง" for the button and the status line. */
const summary = (e: Extras, type: GiftType | null) =>
  [BOXES.find((b) => b.id === e.box)?.name, e.effect && `${EFFECTS.find((x) => x.id === e.effect)!.name}โปรย`, e.item && type && ITEMS[type].name].filter(Boolean).join(" · ");

/** For a draft that is already unlocked: the choices, or why there are none. */
export function PaidExtras({ gift, busy }: { gift: { package?: string } | null; busy: boolean }) {
  if (gift?.package === "forever") return <><ForeverPicker unlocked busy={busy} /><SecondPicker unlocked busy={busy} /></>;
  if (gift?.package === "darling") return <SecondPicker unlocked busy={busy} />;
  return <p className="text-xs leading-5 text-ink-soft">กล่องพิเศษ เอฟเฟกต์โปรย และของแต่งพิเศษใส่ได้กับแพ็ก Forever ส่วนของขวัญซ่อนใส่ได้กับ Darling และ Forever เลือกได้ตอนทำของขวัญชิ้นใหม่</p>;
}

/** The special box, falling effect and special item of the Forever package. Anyone can try them; sending them needs Forever. */
export default function ForeverPicker({ unlocked, busy }: { unlocked: boolean; busy: boolean }) {
  const { extras, type } = useForever();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  if (!type) return null;
  const picked = hasExtras(extras), item = ITEMS[type];
  return (
    <details className="sticker-sm @container mb-4 bg-butter" open={open} onToggle={(e) => setOpen(e.currentTarget.open)} data-forever-picker>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
        <span className="flex shrink-0 -space-x-3" aria-hidden>
          <GiftBox box={type === "countdown" ? "balloon" : "ribbon"} still className="w-10" /><GiftBox box="chest" still className="w-10" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block">ของพิเศษ Forever</b>
          <span className="block text-xs leading-5 text-ink-soft">{picked ? summary(extras, type) : unlocked ? "เลือกใส่ในของขวัญชิ้นนี้ได้เลย" : "ลองเล่นได้ฟรี ส่งได้กับแพ็ก Forever"}</span>
        </span>
        <span aria-hidden className={`text-lg transition ${open ? "rotate-180" : ""}`}>▾</span>
      </summary>
      <fieldset disabled={busy} className="space-y-4 border-t-2 border-ink/15 p-3">
        {type !== "countdown" && (
          <div className="space-y-2">
            <p id="fx-box" className="text-sm font-bold">กล่องที่ผู้รับแกะ</p>
            <div role="group" aria-labelledby="fx-box" className="grid grid-cols-2 gap-2 @[420px]:grid-cols-4">
              {BOXES.map((b) => {
                const on = extras.box === b.id;
                return (
                  <button key={b.id} type="button" aria-pressed={on} onClick={() => changeExtras({ box: on ? null : b.id })}
                    className={`flex flex-col items-center rounded-2xl border-2 p-2 text-center transition ${on ? "border-ink bg-pink shadow-[2px_3px_0_var(--color-ink)]" : "border-ink/25 bg-white hover:border-ink"}`}>
                    <GiftBox box={b.id} seal={extras.seal} still className="my-1 h-20 w-full" />
                    <span className="text-xs font-bold leading-5">{b.name}{on && " ✓"}</span>
                  </button>
                );
              })}
            </div>
            {extras.box && (
              <label className="block text-sm font-bold">ชื่อย่อบนกล่อง (ไม่ใส่ก็ได้)
                <input className="field mt-1 font-normal" value={extras.seal} autoComplete="off" placeholder="เช่น A♥B" aria-describedby="fx-seal"
                  onChange={(e) => changeExtras({ seal: Array.from(e.target.value).slice(0, SEAL_MAX).join("") })} />
                <span id="fx-seal" className="mt-1 block text-xs font-normal text-ink-soft">ไม่เกิน {SEAL_MAX} ตัวอักษร</span>
              </label>
            )}
          </div>
        )}
        <div className="space-y-2">
          <p id="fx-fall" className="text-sm font-bold">สิ่งที่โปรยรอบของขวัญ</p>
          <div role="group" aria-labelledby="fx-fall" className="flex flex-wrap gap-2">
            {EFFECTS.map((x) => (
              <button key={x.id} type="button" className="chip" aria-pressed={extras.effect === x.id} onClick={() => changeExtras({ effect: extras.effect === x.id ? null : x.id })}>
                <span aria-hidden>{EFFECT_ICON[x.id]}</span> {x.name}
              </button>
            ))}
          </div>
        </div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border-2 border-ink/25 bg-white p-3">
          <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[#3B2F4A]" checked={extras.item} onChange={(e) => changeExtras({ item: e.target.checked })} />
          <span><b className="text-sm">{item.name}</b><span className="block text-xs leading-5 text-ink-soft">{item.note}</span></span>
        </label>
        <p className="text-xs leading-5 text-ink-soft">ของขวัญที่จ่ายเงินทุกแพ็กไม่มีโลโก้บนของขวัญ รูป และคลิป</p>
        {(extras.box || extras.effect) && (
          <button type="button" className="btn btn-ghost w-full" onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); setPreview(true); }}>
            {type === "countdown" ? "ดูตัวอย่างที่โปรย" : "ดูตัวอย่างตอนเปิด"}
          </button>
        )}
      </fieldset>
      {preview && <ExtrasPreview extras={extras} close={() => setPreview(false)} />}
    </details>
  );
}
