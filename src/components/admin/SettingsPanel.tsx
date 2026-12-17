"use client";

import { useState } from "react";
import Toggle from "./Toggle";
import { Badge, Panel } from "./ui";
import { ADMINS } from "@/lib/adminMock";

export default function SettingsPanel() {
  const [s, setS] = useState({ maintenance: false, showcase: true, autoHide: true, newGifts: true });
  const set = (k: keyof typeof s) => (v: boolean) => setS((o) => ({ ...o, [k]: v }));
  return (
    <div className="space-y-5">
      <Panel title="ทั่วไป">
        <div className="divide-y divide-ink/15">
          <Toggle on={s.newGifts} onChange={set("newGifts")} label="เปิดให้สร้างของขวัญใหม่" hint="ปิดชั่วคราวได้ ลิงก์ที่ส่งไปแล้วยังเปิดดูได้" />
          <Toggle on={s.maintenance} onChange={set("maintenance")} label="โหมดปิดปรับปรุง" hint="แสดงหน้าแจ้งปิดปรับปรุงให้ผู้เข้าชมทั่วไป" />
        </div>
      </Panel>
      <Panel title="ตู้โชว์เค้กและการรายงาน">
        <div className="divide-y divide-ink/15">
          <Toggle on={s.showcase} onChange={set("showcase")} label="เปิดตู้โชว์เค้กสาธารณะ" hint="โชว์เฉพาะหน้าตาเค้กที่ผู้ส่งเลือกเอง" />
          <Toggle on={s.autoHide} onChange={set("autoHide")} label="ซ่อนอัตโนมัติเมื่อมีรายงานครบ 3 บัญชี" />
        </div>
      </Panel>
      <Panel title="งานอัตโนมัติ">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div><code className="font-mono font-bold">/api/cron/purge-clips</code><div className="text-ink-soft">ลบคลิปหน้าผู้รับที่หมดอายุ ทุกวัน 19:00 UTC (02:00 น. ไทย)</div></div>
          <Badge bg="bg-mint">ตั้งใน vercel.json</Badge>
        </div>
      </Panel>
      <Panel title="ผู้ดูแลระบบ" sub="ตัวอย่างการแบ่งสิทธิ์ · ยังไม่มีระบบล็อกอินจริง">
        <ul className="divide-y divide-ink/15">
          {ADMINS.map((a) => (
            <li key={a.name} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div><b>{a.name}</b><div className="text-ink-soft">{a.note}</div></div><Badge bg="bg-lilac">{a.role}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-soft">ก่อนใช้งานจริงต้องมีการยืนยันตัวตนผู้ดูแลฝั่งเซิร์ฟเวอร์และตรวจสิทธิ์ทุกคำขอ ห้ามพึ่งการซ่อนลิงก์เมนูอย่างเดียว</p>
      </Panel>
    </div>
  );
}
