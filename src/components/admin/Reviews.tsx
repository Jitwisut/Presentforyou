"use client";

import DataTable from "@/components/DataTable";
import { confirmAction } from "@/components/ConfirmModal";
import { moderateReview } from "@/app/admin/(panel)/reviews/actions";
import { GIFT_TYPE_TH } from "@/lib/adminLabels";
import type { ReviewRow } from "@/lib/adminData";
import { REVIEW_REASONS, type ReviewReason, type ReviewStatus } from "@/lib/reviewLabels";
import ActionChip from "./ActionChip";
import { Empty, Filter } from "./Tables";
import { Badge, Panel } from "./ui";
import { useAdminAction } from "./useAdminAction";

const STATUS_TH: Record<ReviewStatus, string> = { pending: "รออ่าน", published: "เผยแพร่แล้ว", hidden: "ไม่แสดง" };
const STATUS_BG: Record<ReviewStatus, string> = { pending: "bg-butter", published: "bg-mint", hidden: "bg-pink" };

export function ReviewsTable({ rows, canEdit }: { rows: (ReviewRow & { date: string })[]; canEdit: boolean }) {
  const { pending, busy, msg, run } = useAdminAction();
  return (
    <Panel sub="ไม่แสดงรีวิวได้เฉพาะสี่เหตุผลที่บอกไว้ในหน้ารีวิว ดาวน้อยไม่ใช่เหตุผล" title="รีวิวจากผู้ใช้">
      <Filter options={[["all", "ทั้งหมด"], ["pending", "รออ่าน"], ["published", "เผยแพร่แล้ว"], ["hidden", "ไม่แสดง"]]} />
      {rows.length === 0 ? <Empty text="ยังไม่มีรีวิว" /> : (
        <DataTable caption="รีวิว" captionHidden
          columns={[{ label: "รีวิว" }, { label: "ดาว", nowrap: true }, { label: "ส่งเมื่อ", nowrap: true }, { label: "สถานะ" }, ...(canEdit ? [{ label: "จัดการ" }] : [])]}
          rows={rows.map(r => ({
            key: r.id,
            cells: [
              <div key="body" className="[overflow-wrap:anywhere]">
                <p className="font-normal whitespace-pre-line">{r.body}</p>
                <p className="mt-1 text-xs text-ink-soft">{r.name} · {GIFT_TYPE_TH[r.type] ?? r.type}</p>
              </div>,
              `${r.rating}/5`,
              r.date,
              <div key="status"><Badge bg={STATUS_BG[r.status]}>{STATUS_TH[r.status]}</Badge>{r.reason && <p className="mt-1 text-xs">{REVIEW_REASONS[r.reason]}</p>}</div>,
              ...(canEdit ? [(
                <div key="actions" className="flex flex-wrap gap-2">
                  {r.status !== "published" && <ActionChip busy={busy === `show:${r.id}`} disabled={pending} onClick={() => run(`show:${r.id}`, () => moderateReview(r.id, r.updated, null))}>เผยแพร่</ActionChip>}
                  {r.status !== "hidden" && (
                    <select aria-label={`ไม่แสดงรีวิวของ ${r.name} เพราะ`} className="field min-h-11 w-auto max-w-full text-sm" value="" disabled={pending}
                      onChange={async event => {
                        const reason = event.target.value as ReviewReason;
                        if (await confirmAction(`ไม่แสดงรีวิวนี้ เพราะ${REVIEW_REASONS[reason]} ใช่ไหม? ผู้รีวิวจะเห็นเหตุผลนี้`)) run(`hide:${r.id}`, () => moderateReview(r.id, r.updated, reason));
                      }}>
                      <option value="" disabled>ไม่แสดง เพราะ…</option>
                      {Object.entries(REVIEW_REASONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  )}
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
