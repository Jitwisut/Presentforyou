import DataTable from "@/components/DataTable";
import { Badge, ErrorPanel, PageTitle, Panel } from "@/components/admin/ui";
import { listing, pageSize, Paging, type Search } from "@/components/admin/Paging";
import { requireAdmin } from "@/lib/adminAuth";
import { loadErrors } from "@/lib/adminData";
import { fmtTime } from "@/lib/adminLabels";

export default async function Page({ searchParams }: { searchParams: Search }) {
  const query = listing(await searchParams, "/admin/errors");
  await requireAdmin({ page: true });
  const r = await loadErrors(pageSize + 1, query.start);
  return (
    <>
      <PageTitle title="ข้อผิดพลาด" sub="หน้าเว็บหรือเซิร์ฟเวอร์ที่พังจริงของผู้ใช้ · เก็บ 30 วัน · ไม่มีลิงก์ของขวัญหรือข้อมูลส่วนตัว" />
      {!r.ok ? <ErrorPanel message={r.error} /> : (
        <div className="space-y-4">
          <p className="text-sm">24 ชั่วโมงล่าสุด <b>{r.data.lastDay}</b> รายการ</p>
          <Paging query={query} length={r.data.rows.length} />
          {r.data.rows.length === 0 ? <Panel><p className="text-sm text-ink-soft">ยังไม่มีข้อผิดพลาด</p></Panel> : (
            <Panel>
              <DataTable caption="ข้อผิดพลาดล่าสุด" captionHidden
                columns={[{ label: "เวลา", nowrap: true }, { label: "ที่มา" }, { label: "หน้า" }, { label: "ข้อความ" }]}
                rows={r.data.rows.slice(0, pageSize).map((e) => ({
                  key: String(e.id),
                  cells: [
                    fmtTime(e.at),
                    <Badge key="source" bg={e.source === "server" ? "bg-pink" : "bg-lilac"}>{e.source === "server" ? "เซิร์ฟเวอร์" : "เบราว์เซอร์"}</Badge>,
                    <span key="path" className="font-mono text-xs">{e.path ?? "—"}</span>,
                    <details key="message">
                      <summary className="cursor-pointer break-words py-2">{e.message}</summary>
                      <div className="space-y-1 pb-2 font-mono text-xs text-ink-soft">
                        {e.digest && <div>digest: {e.digest}</div>}
                        {e.ua && <div className="break-all">{e.ua}</div>}
                        {e.stack && <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all">{e.stack}</pre>}
                      </div>
                    </details>,
                  ],
                }))} />
            </Panel>
          )}
        </div>
      )}
    </>
  );
}
