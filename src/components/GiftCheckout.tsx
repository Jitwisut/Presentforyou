"use client";
import { usePricing, refreshPricing } from "@/lib/siteFlags";
import Modal from "@/components/Modal";
import { confirmAction } from "@/components/ConfirmModal";

import { useState } from "react";
import { PACKAGE_ORDERS, PACKAGES, movesUp, orderPlan, type PackageOrder, type PaidPackage } from "@/lib/packages";
import type { GiftRow } from "@/lib/gifts";
import { supabase } from "@/lib/supabase";

interface Order {
  id: string;
  amount: number;
  name: string;
  qr: string;
  expires: string;
}

/** This gift already has a QR for another package. The message asks whether that one was paid. */
class OpenOrderError extends Error {}

async function request(body: FormData | { plan: PackageOrder; giftId: string; replace?: boolean }) {
  const { data } = await supabase().auth.getSession();
  if (!data.session) throw new Error("เปิดร่างในเบราว์เซอร์เดิมเพื่อตรวจสอบสถานะ");
  const headers = new Headers({ Authorization: "Bearer " + data.session.access_token });
  if (!(body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch("/api/ask/payment", {
    signal: AbortSignal.timeout(30000), method: "POST", headers, body: body instanceof FormData ? body : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    if (result.code === "open_order") throw new OpenOrderError(result.error);
    void refreshPricing();
    throw new Error(result.error || "ตรวจสอบรายการไม่สำเร็จ");
  }
  return result;
}

/** `gift` is a gift that was already sent: same checkout, but the link it has lives on. */
export default function GiftCheckout<P>({ plan, gift, disabled, persist, setGift, run, busy }: {
  plan: PaidPackage; gift?: GiftRow<P>; disabled: boolean; persist: () => Promise<GiftRow<P>>; setGift: (row: GiftRow<P>) => void;
  run: (label: string, action: () => Promise<void>) => Promise<void>; busy: string | null;
}) {
  const [order, setOrder] = useState<(Order & { giftId: string; from: string }) | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const mode = usePricing();
  const enabled = mode === "paid";
  const product = PACKAGES[plan];
  const { price } = PACKAGE_ORDERS[orderPlan(plan, gift)];

  const start = () => run("order", async () => {
    const row = await persist();
    const { data: current, error } = await supabase().from("gifts").select("*").eq("id", row.id).single();
    if (error || !current) throw new Error("ตรวจสถานะไม่ได้ กรุณาตรวจสอบก่อนโอน");
    if (!movesUp(current).includes(plan)) {
      setGift(current as GiftRow<P>);
      return;
    }
    const wanted = { giftId: row.id, plan: orderPlan(plan, current) };
    let result: Order;
    try {
      result = await request(wanted);
    } catch (e) {
      if (!(e instanceof OpenOrderError)) throw e;
      if (!(await confirmAction(e.message))) return;
      result = await request({ ...wanted, replace: true });
    }
    setFile(null);
    setMessage("");
    const counting = current.status === "sent" && Date.parse(current.unlock_at) <= Date.now();
    setOrder({ ...result, giftId: row.id, from: counting ? "ลิงก์เดิม นับจากเวลาที่ตรวจสลิปผ่าน" : "นับจากเวลาเปิดของขวัญ" });
  });

  // Free mode: the server unlocks the package directly, no QR or slip.
  const unlockFree = () => run("order", async () => {
    const row = await persist();
    const { data } = await supabase().auth.getSession();
    if (!data.session) throw new Error("เปิดร่างในเบราว์เซอร์เดิมเพื่อรับแพ็กฟรี");
    const response = await fetch("/api/free-upgrade", {
      method: "POST", signal: AbortSignal.timeout(30000),
      headers: { Authorization: "Bearer " + data.session.access_token, "Content-Type": "application/json" },
      body: JSON.stringify({ giftId: row.id, plan }),
    });
    const result = await response.json().catch(() => ({}));
    const { data: current } = await supabase().from("gifts").select("*").eq("id", row.id).single();
    if (current && !movesUp(current).includes(plan)) {
      setGift(current as GiftRow<P>);
      return;
    }
    void refreshPricing();
    throw new Error(result.error || "รับแพ็กฟรีไม่สำเร็จ ลองใหม่อีกครั้ง");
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
      if (!data || data.package !== plan) throw new Error("ยังไม่พบการปลดล็อกแพ็กเกจ");
      setGift(data as GiftRow<P>);
      setOrder(null);
    } catch (e) {
      setMessage(e instanceof Error && /[ก-๙]/.test(e.message) ? e.message : "ตรวจสถานะไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง");
    }
  });

  if (!order && mode === "loading") return <p role="status">กำลังตรวจราคา…</p>;
  if (!order && mode === "unknown") return <p role="alert" className="alert-error">ตรวจราคาไม่ได้ กรุณาอย่าโอนเงิน <button className="min-h-11 underline" onClick={refreshPricing}>ตรวจอีกครั้ง</button></p>;
  if (!order && mode === "free") {
    return (
      <button className="btn btn-primary w-full py-3" disabled={!!busy || disabled} onClick={event => { event.currentTarget.focus({ preventScroll: true }); void unlockFree(); }}>
        {busy === "order" ? "กำลังปลดล็อก…" : gift ? `เก็บไว้ ${product.duration} ฟรี` : `รับแพ็ก ${product.name} ฟรี`}
      </button>
    );
  }

  return (
    <>
      <button className="btn btn-primary w-full py-3" disabled={!!busy || disabled || !enabled} onClick={event => { event.currentTarget.focus({ preventScroll: true }); void start(); }}>
        {busy === "order" ? "กำลังสร้าง QR…" : <>ชำระด้วย PromptPay · <span className="whitespace-nowrap">{price} บาท</span></>}
      </button>
      {!enabled && <p className="sticker-sm bg-butter p-3 text-sm">ยังไม่เปิดรับโอน {gift ? "กรุณากลับมาอีกครั้งก่อนหมดเวลาเก็บ" : "แต่งและดูตัวอย่างได้ฟรี กรุณากลับมาชำระภายหลัง"}</p>}
      {order && (
        <Modal title="ชำระด้วย PromptPay" close={() => setOrder(null)} busy={!!busy}><div className="fixed inset-0 z-[var(--z-overlay)] overflow-y-auto bg-ink/50 p-3">
          <div className="sticker mx-auto my-3 max-w-sm space-y-3 bg-white p-4 text-center">
            <div className="flex items-center justify-between">
              <b>PromptPay · {product.name}</b>
              <button className="btn btn-ghost" disabled={!!busy} onClick={() => setOrder(null)}>ปิด</button>
            </div>
            <p className="font-display text-3xl font-bold">{order.amount.toFixed(2)} บาท</p>
            <p className="text-sm">สำหรับของขวัญชิ้นนี้ 1 ชิ้น · ลิงก์ใช้ได้ {product.duration} · {order.from}</p>
            <p className="text-sm font-bold">หากโอนแล้ว อย่าโอนซ้ำ เลือกสลิปอีกครั้งหรือตรวจสถานะด้านล่าง</p>
            {enabled ? <>
            <p className="text-sm">ตรวจชื่อผู้รับก่อนโอน<br /><b>{order.name}</b></p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={order.qr} className="mx-auto w-52" alt="QR พร้อมเพย์สำหรับชำระเงิน" />
            <a className="inline-flex min-h-11 items-center text-sm underline" href={order.qr} download="promptpay.png">บันทึก QR ลงเครื่อง</a>
            </> : <p role="alert" className="alert-error">สถานะการชำระเปลี่ยนแล้ว อย่าโอนเงิน หากโอนแล้วให้ตรวจสถานะหรือติดต่อเรา</p>}
            <p className="text-xs text-ink-soft">รายการหมดอายุ {new Date(order.expires).toLocaleString("th-TH")}<br />รายการ {order.id}</p>
            <div className="space-y-2 rounded-2xl bg-paper p-3 text-left text-sm">
              <label className="block font-bold">แนบสลิป JPG / PNG ไม่เกิน 4 MB
                <input type="file" className="mt-2 block min-h-11 w-full text-xs file:min-h-11 file:mr-2 file:rounded-xl file:bg-mint file:p-2" accept="image/jpeg,image/png" disabled={!!busy} onChange={e => setFile(e.target.files?.[0] ?? null)} />
              </label>
              <p className="text-xs">เมื่อกดตรวจสอบ รูปจะส่งให้ Slip2Go ตรวจรายการ เว็บไม่เก็บรูปสลิป ใช้เบราว์เซอร์เดิมจนกว่าจะได้ลิงก์</p>
            </div>
            <a className="mr-4 inline-block py-3 underline" href="/terms#refund" target="_blank" rel="noreferrer">นโยบายการคืนเงิน</a>
            <a className="inline-block py-3 underline" href="/about#contact" target="_blank" rel="noreferrer">ติดต่อเรื่องการชำระเงิน</a>
            {message && <p role="alert" className="alert-error text-sm">{message} · หากโอนแล้วอย่าโอนซ้ำ</p>}
            <button className="btn btn-primary w-full" disabled={!file || !!busy} onClick={() => verify()}>{busy ? "กำลังตรวจสอบ…" : "ตรวจสลิปและปลดล็อก"}</button>
            <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={() => verify(true)}>ตรวจสถานะการชำระ</button>
          </div>
        </div></Modal>
      )}
    </>
  );
}
