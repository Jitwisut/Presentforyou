import { LogoFull } from "../Doodles";
import PackagePrice from "@/components/PackagePrice";
import Link from "@/components/FeedbackLink";
import { catalog, type Path, tools } from "@/lib/seo/catalog";
import { toolGuides } from "@/lib/seo/tools";
import { minimumPackage, PACKAGES, PACKAGE_IDS } from "@/lib/packages";
import { crumbs, type Questions } from "./Graph";

export function Trail({ path }: { path: Path }) {
  return (
    <nav aria-label="เส้นทางหน้าเว็บ">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        {crumbs(path).map(p => (
          <li key={p}>
            {p === path ? (
              <span aria-current="page">{catalog[p].name}</span>
            ) : (
              <>
                <Link href={p} className="underline">{catalog[p].name}</Link> <span aria-hidden> /</span>
              </>
            )}
          </li>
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
          <p className="mt-2 leading-7 text-ink-soft">{a}</p>
        </details>
      ))}
    </section>
  );
}

export function Plans() {
  return (
    <>
      <p className="mb-2 text-sm text-ink-soft lg:hidden">เลื่อนซ้ายขวาเพื่อดูทุกคอลัมน์</p>
      <div className="sticker-sm overflow-x-auto bg-white" tabIndex={0} role="region" aria-label="เปรียบเทียบแพ็กเกจ">
        <table className="w-full min-w-[460px] text-left text-sm sm:text-base [&_th]:whitespace-nowrap [&_td:nth-child(-n+3)]:whitespace-nowrap">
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
    </>
  );
}

export function GiftComparisonTable() {
  return (
    <>
      <p className="mb-2 text-sm text-ink-soft lg:hidden">เลื่อนซ้ายขวาเพื่อดูทุกคอลัมน์</p>
      <div className="sticker-sm overflow-x-auto bg-white" role="region" aria-label="ตารางเปรียบเทียบของขวัญ เลื่อนซ้ายขวาได้" tabIndex={0}>
        <table className="w-full min-w-[52rem] text-left text-sm sm:text-base">
          <caption className="sr-only">เปรียบเทียบของขวัญออนไลน์ทั้ง 11 แบบบน presentmellow</caption>
          <thead className="bg-butter">
            <tr>
              <th scope="col" className="p-2 sm:p-3">ของขวัญ</th>
              <th scope="col" className="p-2 sm:p-3">เหมาะกับโอกาส</th>
              <th scope="col" className="p-2 sm:p-3">ลูกเล่นเด่น</th>
              <th scope="col" className="p-2 sm:p-3">แพ็กเกจเริ่มต้น</th>
              <th scope="col" className="p-2 sm:p-3">ทำหลายคน</th>
            </tr>
          </thead>
          <tbody>
            {tools.map(tool => {
              const path = `/${tool}` as const;
              const guide = toolGuides[tool];
              const minPkg = minimumPackage(tool);
              return (
                <tr key={tool} className="border-t border-ink/15 align-top">
                  <th scope="row" className="p-2 sm:p-3 whitespace-nowrap">
                    <Link href={path} className="underline">{catalog[path].name}</Link>
                  </th>
                  <td className="p-2 sm:p-3">{guide.bestFor}</td>
                  <td className="p-2 sm:p-3">{guide.highlight}</td>
                  <td className="p-2 sm:p-3 whitespace-nowrap">
                    {minPkg === "starter" ? "Starter (ฟรี)" : "Lover ขึ้นไป"}
                  </td>
                  <td className="p-2 sm:p-3 whitespace-nowrap">{guide.groupSupport ? "ชวนเพื่อนได้" : "ทำ 1–2 คน"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function GuideLinks() {
  return (
    <div className="space-y-2 border-t border-ink/15 pt-5 text-sm">
      <nav aria-label="ของขวัญออนไลน์ทั้งหมด" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-ink-soft">
        {tools.map(tool => {
          const path = `/${tool}` as const;
          return (
            <Link key={tool} href={path} prefetch={false} className="underline hover:text-ink">
              {catalog[path].name}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="ข้อมูลเพิ่มเติม" className="flex flex-wrap justify-center gap-x-5 gap-y-1 py-2 underline">
        <Link href="/gifts">เลือกของขวัญตามโอกาส</Link>
        <Link href="/wishes">รวมคำอวยพร</Link>
        <Link href="/#pricing">เปรียบเทียบแพ็กเกจ</Link>
        <Link href="/about">เกี่ยวกับ presentmellow</Link>
        <Link href="/terms">ข้อกำหนดการใช้งาน</Link>
        <Link href="/privacy">นโยบายความเป็นส่วนตัว</Link>
      </nav>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-dashed border-ink/30 flex flex-col items-center gap-2 px-4 py-6 text-center text-sm text-ink-soft">
      <GuideLinks />
      <LogoFull width={120} />
      presentmellow · ทำด้วยใจ ส่งด้วยลิงก์
    </footer>
  );
}
