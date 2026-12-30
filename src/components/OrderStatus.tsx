"use client";

import { useState } from "react";
import Link from "./FeedbackLink";
import { latestOrder, orderEnds, orderName, SignedOutError } from "@/lib/orders";
import { contact } from "@/lib/seo/catalog";

export default function OrderStatus({ giftId, sent = false }: { giftId: string; sent?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [expired, setExpired] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const check = async () => {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setExpired(false);
    setSignedOut(false);
    try {
      const order = await latestOrder(giftId);
      if (!order) return setNotice("ไม่พบรายการของของขวัญชิ้นนี้ หากโอนแล้วโปรดติดต่อฝ่ายช่วยเหลือก่อนโอนอีกครั้ง");
      const until = new Date(orderEnds(order));
      const late = until.getTime() <= Date.now();
      setExpired(late && !order.paid_at);
      const status = order.paid_at ? sent ? "ตรวจสลิปแล้ว โหลดหน้านี้ใหม่เพื่อดูอายุลิงก์ล่าสุด" : "ตรวจสลิปแล้ว กดทำต่อเพื่อเปิดร่างล่าสุด" :
        late ? "รายการหมดเวลา อย่าโอนซ้ำ" : `ยังไม่ยืนยัน หากโอนแล้ว${sent ? "" : "กดทำต่อ "}เลือกแพ็กเกจเดิมและแนบสลิปอีกครั้ง อย่าโอนซ้ำ`;
      setNotice(`${status} · ${order.baht} บาท · ${orderName(order.plan)} · เลขรายการ ${order.id} · หมดเวลา ${until.toLocaleString("th-TH")}`);
    } catch (e) {
      if (e instanceof SignedOutError) return setSignedOut(true);
      setNotice("ตรวจรายการไม่ได้ อย่าโอนซ้ำ กรุณาลองอีกครั้ง");
    } finally { setBusy(false); }
  };
  return <div className="mt-3 text-sm">
    <button className="chip" onClick={check} disabled={busy}>{busy ? "กำลังตรวจ…" : "โอนแล้ว? ตรวจรายการเดิม"}</button>
    {signedOut ? <Link className="block py-3 underline" href="/login?next=/my">เซสชันหมดอายุ เข้าสู่ระบบอีกครั้ง</Link> :
      <p role="status" className="mt-1">{notice}</p>}
    {(expired || notice) && <a className="inline-block py-3 underline" href={`mailto:${contact.email}`}>ติดต่อฝ่ายช่วยเหลือ</a>}
  </div>;
}
