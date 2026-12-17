"use client";

import { useState } from "react";
import { Badge, Panel, TableWrap, td, th } from "./ui";
import {
  GIFTS, GIFT_STATUS_BG, GIFT_STATUS_TH, GIFT_TYPE_BG, GIFT_TYPE_TH, ORDERS, ORDER_STATUS_BG, ORDER_STATUS_TH, REPORTS, baht,
  type GiftStatus, type OrderStatus,
} from "@/lib/adminMock";

function Filter<T extends string>({ value, onChange, options }: { value: T | "all"; onChange: (v: T | "all") => void; options: [T | "all", string][] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="กรองรายการ">
      {options.map(([k, label]) => (
        <button key={k} type="button" className="chip min-h-11 text-sm" aria-pressed={value === k} onClick={() => onChange(k)}>{label}</button>
      ))}
    </div>
  );
}

export function OrdersTable() {
  const [f, setF] = useState<OrderStatus | "all">("all");
  const rows = ORDERS.filter((o) => f === "all" || o.status === f);
  const total = rows.filter((o) => o.status === "paid").reduce((a, o) => a + o.amount, 0);
  return (
    <Panel>
      <Filter value={f} onChange={setF} options={[["all", "ทั้งหมด"], ["paid", "ตรวจสลิปแล้ว"], ["waiting", "รอสลิป"], ["failed", "สลิปไม่ผ่าน"]]} />
      <TableWrap>
        <thead><tr><th className={th}>เลขรายการ</th><th className={th}>เวลา</th><th className={th}>สินค้า</th><th className={th}>แพ็กเกจ</th><th className={`${th} text-right`}>ยอด</th><th className={th}>สถานะ</th></tr></thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id}>
              <td className={`${td} font-bold`}>{o.id}</td><td className={`${td} whitespace-nowrap`}>{o.at}</td><td className={td}>{o.product}</td><td className={td}>{o.plan}</td>
              <td className={`${td} text-right font-bold`}>{baht(o.amount)}</td>
              <td className={td}><Badge bg={ORDER_STATUS_BG[o.status]}>{ORDER_STATUS_TH[o.status]}</Badge></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <p className="mt-3 text-sm text-ink-soft">{rows.length} รายการ · ยอดที่ชำระแล้วในตารางนี้ <b className="text-ink">{baht(total)}</b></p>
      <p className="mt-1 text-xs text-ink-soft">เว็บไม่เก็บไฟล์สลิป เก็บเฉพาะแฮชเลขอ้างอิงเพื่อกันใช้ซ้ำ (ตาราง ask_orders)</p>
    </Panel>
  );
}

export function GiftsTable() {
  const [f, setF] = useState<GiftStatus | "all">("all");
  const rows = GIFTS.filter((g) => f === "all" || g.status === f);
  return (
    <Panel>
      <Filter value={f} onChange={setF} options={[["all", "ทั้งหมด"], ["live", "ใช้งานอยู่"], ["scheduled", "รอเวลาเปิด"], ["expired", "หมดอายุ"], ["draft", "ร่าง"]]} />
      <TableWrap min="min-w-[720px]">
        <thead><tr><th className={th}>ลิงก์</th><th className={th}>ประเภท</th><th className={th}>ผู้ส่ง → ผู้รับ</th><th className={th}>สร้าง</th><th className={th}>หมดอายุ</th><th className={th}>เปิดดู</th><th className={th}>สถานะ</th></tr></thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.slug}>
              <td className={`${td} font-mono`}>/g/{g.slug}</td>
              <td className={td}><Badge bg={GIFT_TYPE_BG[g.type]}>{GIFT_TYPE_TH[g.type]}</Badge></td>
              <td className={td}>{g.sender} → {g.recipient}</td>
              <td className={`${td} whitespace-nowrap`}>{g.created}</td><td className={`${td} whitespace-nowrap`}>{g.expires}</td>
              <td className={td}>{g.opened ? "เปิดแล้ว" : "ยังไม่เปิด"}</td>
              <td className={td}><Badge bg={GIFT_STATUS_BG[g.status]}>{GIFT_STATUS_TH[g.status]}</Badge></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <p className="mt-3 text-xs text-ink-soft">เนื้อหาของขวัญเป็นข้อมูลส่วนตัวของผู้ส่งและผู้รับ หน้านี้ตั้งใจแสดงแค่ข้อมูลสรุป ไม่แสดงข้อความ รูป หรือเสียง</p>
    </Panel>
  );
}

export function ReportsTable() {
  return (
    <Panel title="รายงานจากตู้โชว์เค้ก" sub="รายงานครบ 3 บัญชีจะซ่อนอัตโนมัติ">
      <TableWrap min="min-w-[560px]">
        <thead><tr><th className={th}>เลขรายงาน</th><th className={th}>รายการ</th><th className={th}>เหตุผล</th><th className={`${th} text-right`}>จำนวน</th><th className={th}>สถานะ</th><th className={th}>จัดการ</th></tr></thead>
        <tbody>
          {REPORTS.map((r) => (
            <tr key={r.id}>
              <td className={`${td} font-bold`}>{r.id}<div className="text-xs font-normal text-ink-soft">{r.at}</div></td>
              <td className={td}>{r.item}</td><td className={td}>{r.reason}</td><td className={`${td} text-right font-bold`}>{r.count}</td>
              <td className={td}><Badge bg={r.hidden ? "bg-pink" : "bg-butter"}>{r.hidden ? "ซ่อนแล้ว" : "รอตรวจ"}</Badge></td>
              <td className={td}><div className="flex gap-2"><button type="button" className="chip min-h-11 text-xs" disabled>{r.hidden ? "คืนการแสดง" : "ซ่อน"}</button><button type="button" className="chip min-h-11 text-xs" disabled>ปัดตก</button></div></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <p className="mt-3 text-xs text-ink-soft">ปุ่มจัดการปิดไว้ในหน้าตัวอย่าง</p>
    </Panel>
  );
}
