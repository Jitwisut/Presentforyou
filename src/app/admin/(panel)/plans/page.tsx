import { Badge, PageTitle, Panel, TableWrap, td, th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/adminAuth";
import { PLAN_GROUPS, baht } from "@/lib/adminLabels";

export default async function Page() {
  await requireAdmin({ page: true });
  return (
    <>
      <PageTitle title="แพ็กเกจและราคา" sub="ราคา อายุลิงก์ และสิทธิ์ที่ลูกค้าได้รับ · หน้านี้แสดงอย่างเดียว" />
      <div className="space-y-5">
        {PLAN_GROUPS.map((g) => (
          <Panel key={g.name} title={g.name}>
            <TableWrap min="min-w-[480px]">
              <thead><tr><th scope="col" className={th}>แพ็กเกจ</th><th scope="col" className={`${th} text-right`}>ราคา</th><th scope="col" className={th}>อายุลิงก์</th><th scope="col" className={th}>สิทธิ์</th></tr></thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.name}>
                    <td className={`${td} font-bold`}>{r.name}</td>
                    <td className={`${td} text-right`}>{r.price === 0 ? <Badge bg="bg-mint">ฟรี</Badge> : <b>{baht(r.price)}</b>}</td>
                    <td className={`${td} whitespace-nowrap`}>{r.duration}</td><td className={td}>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </Panel>
        ))}
      </div>
    </>
  );
}
