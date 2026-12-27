import { LogoFull } from "../Doodles";
import DataTable from "@/components/DataTable";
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
        <details key={q} className="sticker-sm group bg-white">
          {/* the padding belongs to the summary, so the whole card opens the answer */}
          <summary className="list-none gap-2 px-4 py-3 font-bold sm:px-5">
            <span aria-hidden className="shrink-0 transition group-open:rotate-45">+</span>
            <span>{q}</span>
          </summary>
          <p className="px-4 pb-4 leading-7 text-ink-soft sm:px-5">{a}</p>
        </details>
      ))}
    </section>
  );
}

export function Plans() {
  return (
    <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
      <DataTable
        caption="ราคาและอายุลิงก์ เริ่มนับเมื่อถึงเวลาเปิด"
        roomy
        headClass="bg-butter"
        columns={[{ label: "แพ็กเกจ" }, { label: "ต่อชิ้น", nowrap: true }, { label: "เปิดได้", nowrap: true }, { label: "ชนิดที่ส่งได้" }]}
        rows={PACKAGE_IDS.map(id => ({
          key: id,
          cells: [
            PACKAGES[id].name,
            <PackagePrice key="price" regular price={PACKAGES[id].price} />,
            PACKAGES[id].duration,
            id === "starter" ? "ยกเว้นลูกแก้วและต้นไม้ที่โตทุกวัน" : "ทุกชนิด",
          ],
        }))}
      />
    </div>
  );
}

export function GiftComparisonTable() {
  return (
    <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
      <DataTable
        caption="เปรียบเทียบของขวัญออนไลน์ทั้ง 11 แบบบน presentmellow"
        captionHidden
        roomy
        headClass="bg-butter"
        columns={[{ label: "ของขวัญ" }, { label: "เหมาะกับโอกาส" }, { label: "ลูกเล่นเด่น" }, { label: "แพ็กเกจเริ่มต้น", nowrap: true }, { label: "ทำหลายคน", nowrap: true }]}
        rows={tools.map(tool => {
          const guide = toolGuides[tool];
          return {
            key: tool,
            cells: [
              <Link key="name" href={`/${tool}`} className="underline">{catalog[`/${tool}`].name}</Link>,
              guide.bestFor,
              guide.highlight,
              minimumPackage(tool) === "starter" ? "Starter (ฟรี)" : "Lover ขึ้นไป",
              guide.groupSupport ? "ชวนเพื่อนได้" : "ทำ 1–2 คน",
            ],
          };
        })}
      />
    </div>
  );
}

function GuideLinks() {
  return (
    <div className="w-full space-y-3 text-sm max-sm:max-w-sm max-sm:text-left">
      <nav aria-label="ของขวัญออนไลน์ทั้งหมด" className="grid grid-cols-2 gap-x-4 text-ink-soft sm:flex sm:flex-wrap sm:justify-center sm:gap-y-1">
        {tools.map(tool => {
          const path = `/${tool}` as const;
          return (
            <Link key={tool} href={path} prefetch={false} className="underline hover:text-ink">
              {catalog[path].name}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="ข้อมูลเพิ่มเติม" className="grid grid-cols-2 gap-x-4 underline sm:flex sm:flex-wrap sm:justify-center sm:gap-x-5 sm:gap-y-1">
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
