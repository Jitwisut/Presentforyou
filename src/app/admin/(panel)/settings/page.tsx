import { Badge, ErrorPanel, PageTitle, Panel, TableWrap, td, th } from "@/components/admin/ui";
import FreeModeSettings from "@/components/admin/FreeModeSettings";
import { requireAdmin } from "@/lib/adminAuth";
import { loadAdmins, loadAudit, loadFreeMode } from "@/lib/adminData";
import { fmtTime } from "@/lib/adminLabels";

const ACTION_TH: Record<string, string> = {
  "payment_account.add": "เพิ่มบัญชีรับเงิน", "payment_account.primary": "เปลี่ยนบัญชีหลัก", "payment_account.active": "เปิด/ปิดบัญชี",
  "payment_account.remove": "ลบบัญชีรับเงิน", "payments.enabled": "เปิด/ปิดรับชำระเงิน", "free_mode.enabled": "เปิด/ปิดโหมดส่งฟรี",
  "showcase.hide": "ซ่อนเค้กในตู้โชว์", "showcase.unhide": "คืนการแสดงเค้ก", "showcase.clear_reports": "ล้างรายงาน",
};

export default async function Page() {
  const admin = await requireAdmin({ page: true });
  const [admins, audit, free] = await Promise.all([loadAdmins(), loadAudit(30), loadFreeMode()]);
  return (
    <>
      <PageTitle title="ตั้งค่า" sub="โปรโมชัน ใครเข้าแผงนี้ได้ และสิ่งที่ถูกเปลี่ยนล่าสุด" />
      <div className="space-y-5">
        <Panel title="โปรโมชัน" sub="เปิดให้ส่งแพ็กเกจเสียเงินได้ฟรีชั่วคราว">
          {!free.ok ? <ErrorPanel message={free.error} /> : <FreeModeSettings enabled={free.data} canEdit={admin.role === "owner"} />}
        </Panel>

        <Panel title="ผู้ดูแลระบบ" sub="เจ้าของแก้ค่าได้ · ดูอย่างเดียวเห็นข้อมูลแต่แก้ไม่ได้">
          {!admins.ok ? <ErrorPanel message={admins.error} /> : (
            <ul className="divide-y divide-ink/15">
              {admins.data.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0"><b className="break-all">{a.email}</b><div className="text-xs text-ink-soft">เพิ่มเมื่อ {fmtTime(a.created)}</div></div>
                  <Badge bg={a.role === "owner" ? "bg-butter" : "bg-lilac"}>{a.role === "owner" ? "เจ้าของ" : "ดูอย่างเดียว"}</Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-soft">เพิ่มผู้ดูแลโดยสร้างผู้ใช้ใน Supabase Auth แล้วเพิ่มแถวในตาราง admins ตามวิธีใน README</p>
        </Panel>

        <Panel title="บันทึกการเปลี่ยนแปลง (audit log)" sub="30 รายการล่าสุด">
          {!audit.ok ? <ErrorPanel message={audit.error} /> : audit.data.length === 0 ? <p className="text-sm text-ink-soft">ยังไม่มีการเปลี่ยนแปลง</p> : (
            <TableWrap min="min-w-[460px]">
              <thead><tr><th scope="col" className={th}>เวลา</th><th scope="col" className={th}>การกระทำ</th><th scope="col" className={th}>รายละเอียด</th></tr></thead>
              <tbody>
                {audit.data.map((a) => (
                  <tr key={a.id}>
                    <td className={`${td} whitespace-nowrap`}>{fmtTime(a.at)}</td><td className={td}>{ACTION_TH[a.action] ?? a.action}</td>
                    <td className={`${td} font-mono text-xs`}><details><summary className="cursor-pointer py-3">ดูรายละเอียด</summary>{Object.entries(a.detail ?? {}).filter(([key, value]) => ["id", "label", "kind", "last3", "active", "enabled"].includes(key) && ["boolean","string","number"].includes(typeof value)).map(([k, v]) => `${k}: ${String(v)}`).join(" · ") || "—"}</details></td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>

        <Panel title="งานอัตโนมัติ">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div><code className="font-mono font-bold">/api/cron/purge-clips</code><div className="text-ink-soft">ลบคลิปหน้าผู้รับที่หมดอายุ ทุกวัน 19:00 UTC (02:00 น. ไทย) ตั้งใน vercel.json</div></div>
          </div>
        </Panel>
      </div>
    </>
  );
}
