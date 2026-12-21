import PackagePrice from "@/components/PackagePrice";
import Link from "@/components/FeedbackLink";
import { catalog, type Path } from "@/lib/seo/catalog";
import { PACKAGES, PACKAGE_IDS } from "@/lib/packages";
import { crumbs, type Questions } from "./Graph";

export function Trail({ path }: { path: Path }) {
  return (
    <nav aria-label="เส้นทางหน้าเว็บ">
      <ol className="flex flex-wrap gap-2 text-sm text-ink-soft">
        {crumbs(path).map(p => (
          <li key={p}>{p === path ? <span aria-current="page">{catalog[p].name}</span> : (
            <><Link href={p} className="underline">{catalog[p].name}</Link> <span aria-hidden> /</span></>
          )}</li>
        ))}
      </ol>
    </nav>
  );
}

export function Faq({ items }: { items: Questions }) {
  return (
    <section id="faq" className="scroll-mt-20 space-y-3 py-6">
      <h2 className="font-display text-2xl font-bold sm:text-3xl">คำถามที่พบบ่อย</h2>
      {items.map(([q, a]) => (
        <details key={q} className="sticker-sm group bg-white px-5 py-4">
          <summary className="cursor-pointer list-none font-bold">
            <span aria-hidden className="mr-2 inline-block transition group-open:rotate-45">+</span>
            {q}
          </summary>
          <p className="mt-2 text-ink-soft">{a}</p>
        </details>
      ))}
    </section>
  );
}

export function Plans() {
  return (
    <div className="sticker-sm overflow-x-auto bg-white">
      <table className="w-full text-left text-sm sm:text-base">
        <caption className="p-3 text-left font-bold">ราคาและอายุลิงก์ เริ่มนับเมื่อถึงเวลาเปิด</caption>
        <thead className="bg-butter">
          <tr>{["แพ็กเกจ", "ต่อชิ้น", "เปิดได้", "ชนิดที่ส่งได้"].map(label => <th scope="col" key={label} className="p-2 sm:p-3">{label}</th>)}</tr>
        </thead>
        <tbody>
          {PACKAGE_IDS.map(id => {
            const plan = PACKAGES[id];
            return (
              <tr className="border-t border-ink/15" key={id}>
                <th scope="row" className="p-2 sm:p-3">{plan.name}</th>
                <td className="p-2 sm:p-3"><PackagePrice price={plan.price} /></td>
                <td className="p-2 sm:p-3">{plan.duration}</td>
                <td className="p-2 sm:p-3">{id === "starter" ? "ยกเว้นลูกแก้วและต้นไม้ที่โตทุกวัน" : "ทุกชนิด"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function GuideLinks() {
  return (
    <nav aria-label="ข้อมูลเพิ่มเติม" className="flex flex-wrap justify-center gap-x-5 gap-y-3 py-4 text-sm underline">
      <Link href="/gifts">เลือกของขวัญตามโอกาส</Link>
      <Link href="/#pricing">เปรียบเทียบแพ็กเกจ</Link>
      <Link href="/about">เกี่ยวกับ presentmellow</Link>
      <Link href="/terms">ข้อกำหนดการใช้งาน</Link>
      <Link href="/privacy">นโยบายความเป็นส่วนตัว</Link>
    </nav>
  );
}
