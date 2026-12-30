"use client";
import { confirmAction } from "@/components/ConfirmModal";

import ActionChip from "./ActionChip";
import { useAdminAction } from "./useAdminAction";
import { useState } from "react";
import Link from "@/components/FeedbackLink";
import { useSearchParams } from "next/navigation";
import DataTable from "@/components/DataTable";
import { Badge, Panel } from "./ui";
import { GIFT_TYPE_BG, GIFT_TYPE_TH, baht } from "@/lib/adminLabels";
import type { GiftType } from "@/lib/gifts";
import { clearReports, setHidden } from "@/app/admin/(panel)/reports/actions";

export function Filter({ options }: { options: [string, string][] }) {
  const params = useSearchParams();
  const value = params.get("status") || "all";
  return (
    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="กรองรายการ">
      {options.map(([k, label]) => (
        <Link key={k} className="chip min-h-11 text-sm" aria-current={value === k ? "page" : undefined} href={"?" + new URLSearchParams({ status: k, q: params.get("q") ?? "" })}>{label}</Link>
      ))}
    </div>
  );
}

function OrderId({ id }: { id: string }) {
  const [msg, setMsg] = useState("");
  return <button className="w-44 text-left font-mono text-xs font-bold break-all underline" onClick={async event => {
    const target = event.currentTarget;
    try {
      await navigator.clipboard.writeText(id);
      setMsg("คัดลอกแล้ว");
    } catch {
      window.getSelection()?.selectAllChildren(target.firstChild!);
      setMsg("เลือกเลขแล้ว กดคัดลอก");
    }
  }}><span>{id}</span><span role="status" className="block">{msg || "คัดลอกเลข"}</span></button>;
}

export const Empty = ({ text }: { text: string }) => <p className="rounded-2xl border-2 border-dashed border-ink/40 p-6 text-center text-sm text-ink-soft">{text}</p>;

// ---------------------------------------------------------------- orders
export type OrderStatus = "paid" | "waiting" | "retry" | "expired";
export interface OrderView { id: string; at: string; product: string; plan: string; amount: number; attempts: number; status: OrderStatus }
const ORDER_TH: Record<OrderStatus, string> = { paid: "ตรวจสลิปแล้ว", waiting: "รอสลิป", retry: "สลิปยังไม่ผ่าน", expired: "หมดเวลา 24 ชม." };
const ORDER_BG: Record<OrderStatus, string> = { paid: "bg-mint", waiting: "bg-butter", retry: "bg-pink", expired: "bg-white" };

export function OrdersTable({ rows }: { rows: OrderView[] }) {
  const shown = rows;
  const total = shown.filter((o) => o.status === "paid").reduce((a, o) => a + o.amount, 0);
  return (
    <Panel>
      <Filter options={[["all", "ทั้งหมด"], ["paid", "ตรวจสลิปแล้ว"], ["waiting", "รอสลิป"], ["retry", "สลิปยังไม่ผ่าน"], ["expired", "หมดเวลา"]]} />
      {shown.length === 0 ? <Empty text="ยังไม่มีรายการ" /> : (
        <DataTable caption="ออเดอร์" captionHidden
          columns={[{ label: "เลขรายการ" }, { label: "เวลา", nowrap: true }, { label: "สินค้า" }, { label: "แพ็กเกจ" }, { label: "ยอด", end: true, nowrap: true }, { label: "สถานะ" }]}
          rows={shown.map((o) => ({
            key: o.id,
            cells: [
              <OrderId key="id" id={o.id} />,
              o.at,
              o.product,
              o.plan,
              <b key="amount">{baht(o.amount)}</b>,
              <div key="status"><Badge bg={ORDER_BG[o.status]}>{ORDER_TH[o.status]}</Badge>{o.status === "retry" && <span className="ml-1 text-xs text-ink-soft">{o.attempts} ครั้ง</span>}</div>,
            ],
          }))} />
      )}
      <p className="mt-3 text-sm text-ink-soft">{shown.length} รายการ · ยอดที่ชำระแล้วในตารางนี้ <b className="text-ink">{baht(total)}</b></p>
      <p className="mt-1 text-xs text-ink-soft">เว็บไม่เก็บไฟล์สลิป เก็บเฉพาะแฮชเลขอ้างอิงเพื่อกันใช้ซ้ำ</p>
    </Panel>
  );
}

// ---------------------------------------------------------------- gifts
export type GiftStatus = "live" | "scheduled" | "expired" | "draft";
export interface GiftView { slug: string; type: GiftType; plan: string; created: string; expires: string; opened: boolean; status: GiftStatus }
const GIFT_TH: Record<GiftStatus, string> = { live: "ใช้งานอยู่", scheduled: "รอเวลาเปิด", expired: "หมดอายุ", draft: "ร่าง" };
const GIFT_BG: Record<GiftStatus, string> = { live: "bg-mint", scheduled: "bg-butter", expired: "bg-lilac", draft: "bg-white" };

export function GiftsTable({ rows }: { rows: GiftView[] }) {
  const shown = rows;
  return (
    <Panel>
      <Filter options={[["all", "ทั้งหมด"], ["live", "ใช้งานอยู่"], ["scheduled", "รอเวลาเปิด"], ["expired", "หมดอายุ"], ["draft", "ร่าง"]]} />
      {shown.length === 0 ? <Empty text="ยังไม่มีของขวัญ" /> : (
        <DataTable caption="ของขวัญทั้งหมด" captionHidden
          columns={[{ label: "ลิงก์" }, { label: "ประเภท" }, { label: "แพ็กเกจ" }, { label: "สร้าง" }, { label: "หมดอายุ" }, { label: "เปิดดู" }, { label: "สถานะ" }]}
          rows={shown.map((g) => ({
            key: g.slug,
            cells: [
              <span key="slug" className="font-mono">{g.slug}</span>,
              <Badge key="type" bg={GIFT_TYPE_BG[g.type]}>{GIFT_TYPE_TH[g.type]}</Badge>,
              g.plan,
              g.created,
              g.expires,
              g.opened ? "เปิดแล้ว" : "ยังไม่เปิด",
              <Badge key="status" bg={GIFT_BG[g.status]}>{GIFT_TH[g.status]}</Badge>,
            ],
          }))} />
      )}
      <p className="mt-3 text-xs text-ink-soft">เนื้อหา ชื่อผู้ส่ง/ผู้รับ รูป และเสียงเป็นข้อมูลส่วนตัว หน้านี้จึงไม่แสดง และไม่ลิงก์ไปเปิดดู (การเปิดจะถูกนับเป็นผู้รับเปิดแล้ว)</p>
    </Panel>
  );
}

// ---------------------------------------------------------------- reports
export interface ReportView { id: string; title: string; reports: number; likes: number; hidden: boolean; created: string }

export function ReportsTable({ rows, canEdit }: { rows: ReportView[]; canEdit: boolean }) {
  const { pending, busy, msg, run } = useAdminAction();
  return (
    <Panel title="รายงานจากตู้โชว์เค้ก" sub="รายงานครบ 3 บัญชีจะซ่อนอัตโนมัติ">
      {rows.length === 0 ? <Empty text="ยังไม่มีรายงาน" /> : (
        <DataTable caption="เค้กที่ถูกรายงาน" captionHidden
          columns={[{ label: "ชื่อเค้ก" }, { label: "วันที่ลง", nowrap: true }, { label: "รายงาน", end: true }, { label: "หัวใจ", end: true }, { label: "สถานะ" }, ...(canEdit ? [{ label: "จัดการ" }] : [])]}
          rows={rows.map((r) => ({
            key: r.id,
            cells: [
              r.title,
              r.created,
              <b key="reports">{r.reports}</b>,
              r.likes,
              <Badge key="status" bg={r.hidden ? "bg-pink" : "bg-butter"}>{r.hidden ? "ซ่อนแล้ว" : "รอตรวจ"}</Badge>,
              ...(canEdit ? [(
                <div key="actions" className="flex flex-wrap gap-2">
                  <ActionChip busy={busy === `hidden:${r.id}`} disabled={pending} onClick={async () => await confirmAction(`${r.hidden ? "แสดงอีกครั้งในตู้โชว์สาธารณะ" : "ซ่อนจากตู้โชว์"} “${r.title}” หรือไม่?`) && run(`hidden:${r.id}`, () => setHidden(r.id, !r.hidden))}>{r.hidden ? "คืนการแสดง" : "ซ่อน"}</ActionChip>
                  <ActionChip busy={busy === `clear:${r.id}`} disabled={pending || !r.reports} onClick={async () => await confirmAction(`ล้างรายงานของ “${r.title}” โดยคงสถานะการแสดงเดิมหรือไม่?`) && run(`clear:${r.id}`, () => clearReports(r.id))}>ล้างรายงาน</ActionChip>
                </div>
              )] : []),
            ],
          }))} />
      )}
      <p className="mt-3 text-sm" role="status">{msg.error ? <span className="font-semibold text-[#a12540]">{msg.error}</span> : msg.ok}</p>
      {!canEdit && <p className="mt-1 text-xs text-ink-soft">บัญชีนี้ดูได้อย่างเดียว</p>}
    </Panel>
  );
}
