"use client";
import { confirmAction } from "@/components/ConfirmModal";

import { setFreeMode } from "@/app/admin/(panel)/settings/actions";
import { useAdminAction } from "./useAdminAction";
import Toggle from "./Toggle";
import { FREE_DRAFT_DAYS } from "@/lib/packages";

/** The switch shows the saved value; the server action revalidates this page so `enabled` follows the change. */
export default function FreeModeSettings({ enabled, canEdit }: { enabled: boolean; canEdit: boolean }) {
  const { pending, busy, msg, run } = useAdminAction();
  const change = async (v: boolean) => {
    const ask = v
      ? "เปิดโหมดส่งฟรี? ทุกคนจะเลือก Lover Darling หรือ Forever ได้โดยไม่ต้องจ่ายเงินจนกว่าจะปิด"
      : "ปิดโหมดส่งฟรี? ชิ้นที่ส่งแล้วใช้ได้ตามเดิม ร่างที่รับแพ็กฟรีไว้ต้องส่งภายใน " + FREE_DRAFT_DAYS + " วัน ส่วนชิ้นใหม่ต้องจ่ายตามราคาปกติ";
    if (await confirmAction(ask)) run("free", () => setFreeMode(v));
  };
  return (
    <div>
      {!canEdit && <p className="mb-2 font-bold">บัญชีนี้ดูได้อย่างเดียว</p>}
      <Toggle on={enabled} disabled={!canEdit || pending} busy={busy === "free"} onChange={change} label="โหมดส่งฟรีทุกแพ็กเกจ"
        hint="ผู้ส่งเลือก Lover (15 วัน) Darling (30 วัน) หรือ Forever (1 ปี) ได้ในราคา 0 บาท ไม่ต้องโอน และมีแถบประกาศบนหน้าเว็บ ใช้ได้แม้ปิดรับชำระเงินอยู่" />
      <p className={msg.error ? "text-sm font-semibold text-[#a12540]" : "text-sm"} role="status">{msg.error ?? msg.ok}</p>
    </div>
  );
}
