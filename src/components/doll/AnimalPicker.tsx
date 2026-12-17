"use client";

import { useState } from "react";
import Image from "next/image";
import { ANIMALS, ANIMAL_BY_ID, withAnimal, type DollDoc, type AnimalId } from "@/lib/doll";
import { DOLL_PLANS, isDollPlan, type DollPlan } from "@/lib/dollPlans";
import type { GiftRow } from "@/lib/gifts";
import GiftCheckout from "../GiftCheckout";
import { useGiftSend } from "../GiftSendControls";

type Props = {
  doc: DollDoc;
  update: (change: (doc: DollDoc) => DollDoc) => void;
  gift: GiftRow<DollDoc> | null;
  persist: () => Promise<GiftRow<DollDoc>>;
  setGift: (row: GiftRow<DollDoc>) => void;
  enabled: boolean;
};

export default function AnimalPicker({ doc, gift, persist, setGift, enabled, update }: Props) {
  const [special, showSpecial] = useState(!!ANIMAL_BY_ID[doc.animal].feature);
  const [partner, editPartner] = useState(false);
  const [offer, setOffer] = useState<{ plan: DollPlan; animal: AnimalId } | null>(null);
  const { run, busy, error } = useGiftSend(persist, setGift);
  const plan = gift?.doll_plan;
  const paid = isDollPlan(plan);
  const active = partner && doc.partner ? doc.partner : doc.animal;
  const choose = (animal: AnimalId) => {
    if (!paid && ANIMAL_BY_ID[animal].feature) return setOffer({ plan: "single", animal });
    update(d => partner && d.partner ? { ...d, partner: animal } : withAnimal(d, animal));
  };
  const pair = () => {
    if (plan !== "duo") return setOffer({ plan: "duo", animal: doc.animal });
    editPartner(!doc.partner);
    update(d => ({ ...d, partner: d.partner ? null : "bunny" }));
  };
  return <div className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <b className="text-sm">{paid ? DOLL_PLANS[plan].name + " · " + DOLL_PLANS[plan].duration : "เดี่ยวฟรี · 24 ชม."}</b>
      <button className="chip bg-white text-xs" onClick={pair} aria-pressed={!!doc.partner}>
        {doc.partner ? "กลับเป็นตัวเดียว" : plan === "duo" ? "เพิ่มอีกตัว" : "ตุ๊กตาคู่ · 59 บาท"}
      </button>
    </div>
    {doc.partner && <div className="space-y-2 text-xs">
      <div className="flex gap-2">
        <button className="chip" aria-pressed={!partner} onClick={() => editPartner(false)}>ตัวแรก · {ANIMAL_BY_ID[doc.animal].th}</button>
        <button className="chip" aria-pressed={partner} onClick={() => editPartner(true)}>ตัวคู่ · {ANIMAL_BY_ID[doc.partner].th}</button>
      </div>
      <p>เลือกสัตว์และตั้งชื่อแยกกัน ทั้งคู่ใช้ชุดและท่าทางเดียวกัน</p>
    </div>}
    <div className="grid grid-cols-2 rounded-2xl bg-ink/5 p-1 text-sm font-bold">
      {[false, true].map(premium => <button key={String(premium)} aria-pressed={special === premium}
        className={`rounded-xl py-2 ${special === premium ? "bg-white shadow-sm" : "text-ink-soft"}`}
        onClick={() => showSpecial(premium)}>{premium ? paid ? "พิเศษ · 15 ตัว" : "พิเศษ · เริ่ม 39 บาท" : "ฟรี · 15 ตัว"}</button>)}
    </div>
    <div className="grid grid-cols-5 gap-1.5 max-[374px]:grid-cols-4">
      {ANIMALS.filter(a => !!a.feature === special).map(a =>
        <button key={a.id} aria-pressed={active === a.id} onClick={() => choose(a.id)}
          className={`rounded-xl border-2 py-1 text-xs font-bold ${active === a.id ? "border-ink bg-pink" : "border-transparent bg-white"}`}>
          <Image className="mx-auto w-full px-1" src={`/dolls/${a.id}.webp`} alt="" width={76} height={76} unoptimized />
          {a.th}
        </button>)}
    </div>
    {special && !paid && <p className="text-xs text-ink-soft">แตะดูรูปและรายละเอียดก่อนเลือกแพ็ก ชำระครั้งเดียวต่อของขวัญ ผู้รับเปิดฟรี</p>}
    {ANIMAL_BY_ID[active].feature && <p className="text-sm">{ANIMAL_BY_ID[active].th} · {ANIMAL_BY_ID[active].feature}</p>}
    {offer && <div className="fixed inset-0 z-50 overflow-auto bg-ink/50 p-4" role="dialog" aria-modal="true" aria-label="เลือกแพ็กตุ๊กตา">
      <section className="sticker mx-auto my-4 max-w-sm space-y-3 bg-paper p-5 text-center">
        <div className="flex items-center justify-between"><h2 className="font-display text-xl font-bold">{ANIMAL_BY_ID[offer.animal].th}</h2>
          <button className="chip" disabled={!!busy} onClick={() => setOffer(null)}>ปิด</button></div>
        <div className="flex justify-center">
          <Image src={`/dolls/${offer.animal}.webp`} width={144} height={144} alt={ANIMAL_BY_ID[offer.animal].th} unoptimized />
          {offer.plan === "duo" && <Image src="/dolls/bunny.webp" width={144} height={144} alt="กระต่าย" unoptimized />}
        </div>
        <p>{ANIMAL_BY_ID[offer.animal].feature}</p>
        {paid || gift?.status === "sent" ? <p>ของขวัญชิ้นนี้เลือกแพ็กแล้ว สร้างของขวัญชิ้นใหม่เพื่อเลือกแพ็กอื่น</p> : <>
          {(["single","duo"] as const).map(id => <button key={id} className="chip w-full text-sm" aria-pressed={offer.plan === id} disabled={!!busy}
            onClick={() => setOffer({ ...offer, plan: id })}>{DOLL_PLANS[id].name} · {DOLL_PLANS[id].price} บาท · {DOLL_PLANS[id].duration}</button>)}
          <p className="text-sm">{offer.plan === "single" ? "เลือกได้ 1 ตัว" : "เลือกได้ 2 ตัว จับคู่ตัวพิเศษได้ทั้งคู่"} จากทั้งหมด 30 ตัว เปลี่ยนตัวได้ระหว่างแต่ง</p>
          <p className="text-xs">ราคาต่อของขวัญหนึ่งชิ้น ผู้รับเปิดฟรี อายุลิงก์เริ่มนับจากเวลาเปิดที่ตั้งไว้ เลือกแพ็กก่อนจ่าย เปลี่ยนแพ็กภายหลังไม่ได้</p>
          <GiftCheckout key={offer.plan} plan={offer.plan} enabled={enabled} disabled={false} persist={persist} run={run} busy={busy}
            setGift={row => {
              setGift(row);
              update(d => ({ ...withAnimal(d, offer.animal), partner: row.doll_plan === "duo" ? "bunny" : null }));
              editPartner(false);
              setOffer(null);
            }} />
          {error && <p role="alert">{error}</p>}
        </>}
      </section>
    </div>}
  </div>;
}
