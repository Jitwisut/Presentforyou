import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import { GiftsTable } from "@/components/admin/Tables";
import { requireAdmin } from "@/lib/adminAuth";
import { loadGifts } from "@/lib/adminData";
import { PLAN_NAME, fmtDay } from "@/lib/adminLabels";

export default async function Page() {
  await requireAdmin({ page: true });
  const r = await loadGifts();
  return (
    <>
      <PageTitle title="ของขวัญทั้งหมด" sub="ทั้ง 7 ประเภท · ช่อดอกไม้ เค้ก ตุ๊กตาถัก โฟโต้บูธ บอกรัก ต้นคริสต์มาส ลูกแก้วหิมะ" />
      {r.ok ? <GiftsTable rows={r.data.map((g) => ({ slug: g.slug, type: g.type, plan: PLAN_NAME[g.plan] ?? g.plan, created: fmtDay(g.created), expires: fmtDay(g.expires), opened: g.opened, status: g.status }))} /> : <ErrorPanel message={r.error} />}
    </>
  );
}
