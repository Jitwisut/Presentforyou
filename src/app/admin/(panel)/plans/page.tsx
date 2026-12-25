import DataTable from "@/components/DataTable";
import { Badge, PageTitle, Panel } from "@/components/admin/ui";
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
            <DataTable few caption={g.name} captionHidden
              columns={[{ label: "แพ็กเกจ", nowrap: true }, { label: "ราคา", end: true, nowrap: true }, { label: "อายุลิงก์", nowrap: true }, { label: "สิทธิ์" }]}
              rows={g.rows.map((r) => ({
                key: r.name,
                cells: [r.name, r.price === 0 ? <Badge key="price" bg="bg-mint">ฟรี</Badge> : <b key="price">{baht(r.price)}</b>, r.duration, r.note],
              }))} />
          </Panel>
        ))}
      </div>
    </>
  );
}
