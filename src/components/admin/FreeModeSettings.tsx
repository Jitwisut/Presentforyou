"use client";

import { setFreeMode } from "@/app/admin/(panel)/settings/actions";
import { useAdminAction } from "./useAdminAction";
import Toggle from "./Toggle";

/** The switch shows the saved value; the server action revalidates this page so `enabled` follows the change. */
export default function FreeModeSettings({ enabled, canEdit }: { enabled: boolean; canEdit: boolean }) {
  const { pending, busy, msg, run } = useAdminAction();
  const change = (v: boolean) => {
    const ask = v
      ? "เปิดโหมดส่งฟรี? ทุกคนจะเลือก Lover หรือ Forever ได้โดยไม่ต้องจ่ายเงินจนกว่าจะปิด"
      : "ปิดโหมดส่งฟรี? ของขวัญที่ปลดล็อกไปแล้วยังใช้ได้ตามเดิม แต่ชิ้นใหม่ต้องจ่ายตามราคาปกติ";
    if (confirm(ask)) run("free", () => setFreeMode(v));
  };
  return (
    <div>
      <Toggle on={enabled} disabled={!canEdit || pending} busy={busy === "free"} onChange={change} label="โหมดส่งฟรีทุกแพ็กเกจ"
        hint="ผู้ส่งเลือก Lover (15 วัน) หรือ Forever (30 วัน) ได้ในราคา 0 บาท ไม่ต้องโอน และมีแถบประกาศบนหน้าเว็บ ใช้ได้แม้ปิดรับชำระเงินอยู่" />
      <p className={msg.error ? "text-sm font-semibold text-[#a12540]" : "text-sm"} role="status">{msg.error ?? msg.ok}</p>
    </div>
  );
}
