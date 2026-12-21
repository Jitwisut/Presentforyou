import { Badge, ErrorPanel, PageTitle, Panel, TableWrap, td, th } from "@/components/admin/ui";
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
            <TableWrap min="min-w-[640px]">
              <thead><tr><th scope="col" className={th}>เวลา</th><th scope="col" className={th}>ที่มา</th><th scope="col" className={th}>หน้า</th><th scope="col" className={th}>ข้อความ</th></tr></thead>
              <tbody>
                {r.data.rows.slice(0, pageSize).map((e) => (
                  <tr key={e.id}>
                    <td className={`${td} whitespace-nowrap`}>{fmtTime(e.at)}</td>
                    <td className={td}><Badge bg={e.source === "server" ? "bg-pink" : "bg-lilac"}>{e.source === "server" ? "เซิร์ฟเวอร์" : "เบราว์เซอร์"}</Badge></td>
                    <td className={`${td} font-mono text-xs break-all`}>{e.path ?? "—"}</td>
                    <td className={`${td} text-sm`}>
                      <details>
                        <summary className="cursor-pointer break-words py-2">{e.message}</summary>
                        <div className="space-y-1 pb-2 font-mono text-xs text-ink-soft">
                          {e.digest && <div>digest: {e.digest}</div>}
                          {e.ua && <div className="break-all">{e.ua}</div>}
                          {e.stack && <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all">{e.stack}</pre>}
                        </div>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </div>
      )}
    </>
  );
}
