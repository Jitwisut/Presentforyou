"use client";

import { useState } from "react";
import { globePlan } from "@/lib/globe";
import { DOLL_PLANS, isDollPlan, type DollPlan } from "@/lib/dollPlans";
import { ASK_PLANS, type PaidPlan } from "@/lib/askPlans";
import type { GiftRow } from "@/lib/gifts";
import { supabase } from "@/lib/supabase";

interface Order {
  id: string;
  amount: number;
  name: string;
  qr: string;
  expires: string;
}

async function request(body: FormData | { plan: PaidPlan | DollPlan | "snowglobe"; giftId: string }) {
  const { data } = await supabase().auth.getSession();
  if (!data.session) throw new Error("เปิดร่างในเบราว์เซอร์เดิมเพื่อตรวจสอบสถานะ");
  const headers = new Headers({ Authorization: "Bearer " + data.session.access_token });
  if (!(body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch("/api/ask/payment", {
    method: "POST", headers, body: body instanceof FormData ? body : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "ตรวจสอบรายการไม่สำเร็จ");
  return result;
}

export default function GiftCheckout<P>({ plan, enabled, disabled, persist, setGift, run, busy }: {
  plan: PaidPlan | DollPlan | "snowglobe"; enabled: boolean; disabled: boolean; persist: () => Promise<GiftRow<P>>; setGift: (row: GiftRow<P>) => void;
  run: (label: string, action: () => Promise<void>) => Promise<void>; busy: string | null;
}) {
  const [order, setOrder] = useState<(Order & { giftId: string }) | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const product = plan === "snowglobe" ? globePlan : isDollPlan(plan) ? DOLL_PLANS[plan] : ASK_PLANS[plan];

  const start = () => run("order", async () => {
    const row = await persist();
    const current = plan === "snowglobe" ? row.tier : isDollPlan(plan) ? row.doll_plan : row.ask_plan;
    if (row.status !== "draft" || (current && current !== "free")) return;
    const result: Order = await request({ giftId: row.id, plan });
    setFile(null);
    setMessage("");
    setOrder({ ...result, giftId: row.id });
  });

  const verify = (refresh = false) => run("verify", async () => {
    if (!order) return;
    setMessage("");
    try {
      if (!refresh) {
        if (!file || file.size > 4_000_000 || !["image/png", "image/jpeg"].includes(file.type))
          throw new Error("เลือกรูปสลิป JPG หรือ PNG ไม่เกิน 4 MB");
        const form = new FormData();
        form.set("file", file);
        form.set("id", order.id);
        await request(form);
      }
      const { data } = await supabase().from("gifts").select("*").eq("id", order.giftId).single();
      if (!data || (plan === "snowglobe" ? data.type !== "snowglobe" || data.tier !== "days_7" : (isDollPlan(plan) ? data.doll_plan : data.ask_plan) !== plan)) throw new Error("ยังไม่พบการปลดล็อกแพ็กเกจ");
      setGift(data as GiftRow<P>);
      setOrder(null);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "ตรวจสถานะไม่สำเร็จ");
    }
  });

  return (
    <>
      <button className="btn btn-primary w-full py-3" disabled={!!busy || disabled || !enabled} onClick={start}>
        {busy === "order" ? "กำลังสร้าง QR…" : `ชำระด้วย PromptPay · ${product.price} บาท`}
      </button>
      {!enabled && <p className="sticker-sm bg-butter p-3 text-sm">{plan === "snowglobe" ? "ยังไม่เปิดรับโอน แต่งและดูตัวอย่างได้ฟรี" : "ยังไม่เปิดรับโอน ลองดูตัวอย่างแพ็กเกจได้ หรือเลือก Free เพื่อส่งฟรี"}</p>}
      {order && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-ink/50 p-3" role="dialog" aria-modal="true" aria-label="ชำระด้วย PromptPay">
          <div className="sticker mx-auto my-3 max-w-sm space-y-3 bg-white p-4 text-center">
            <div className="flex items-center justify-between">
              <b>PromptPay · {product.name}</b>
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => setOrder(null)}>ปิด</button>
            </div>
            <p className="font-display text-3xl font-bold">{order.amount.toFixed(2)} บาท</p>
            <p className="text-sm">ลิงก์ใช้ได้ {product.duration} นับจากเวลาเปิดของขวัญ</p>
            <p className="text-sm">ตรวจชื่อผู้รับก่อนโอน<br /><b>{order.name}</b></p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={order.qr} className="mx-auto w-52" alt="QR พร้อมเพย์สำหรับชำระเงิน" />
            <a className="inline-flex min-h-11 items-center text-sm underline" href={order.qr} download="promptpay.png">บันทึก QR ลงเครื่อง</a>
            <p className="text-xs text-ink-soft">โอนและส่งสลิปก่อน {new Date(order.expires).toLocaleString("th-TH")}<br />รายการ {order.id}</p>
            <div className="space-y-2 rounded-2xl bg-paper p-3 text-left text-sm">
              <label className="block font-bold">แนบสลิป JPG / PNG ไม่เกิน 4 MB
                <input type="file" className="mt-2 block w-full text-xs file:mr-2 file:rounded-xl file:bg-mint file:p-2" accept="image/jpeg,image/png" disabled={!!busy} onChange={e => setFile(e.target.files?.[0] ?? null)} />
              </label>
              <p className="text-xs">เมื่อกดตรวจสอบ รูปจะส่งให้ Slip2Go ตรวจรายการ เว็บไม่เก็บรูปสลิป ใช้เบราว์เซอร์เดิมจนกว่าจะได้ลิงก์</p>
            </div>
            {message && <p role="alert" className="rounded-xl bg-pink p-2 text-sm">{message} · หากโอนแล้วอย่าโอนซ้ำ</p>}
            <button className="btn btn-primary w-full" disabled={!file || !!busy} onClick={() => verify()}>{busy ? "กำลังตรวจสอบ…" : "ตรวจสลิปและปลดล็อก"}</button>
            <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={() => verify(true)}>ตรวจสถานะการชำระ</button>
          </div>
        </div>
      )}
    </>
  );
}
