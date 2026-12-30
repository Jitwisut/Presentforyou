import { LogoFull } from "../Doodles";
import DataTable from "@/components/DataTable";
import PackagePrice from "@/components/PackagePrice";
import Link from "@/components/FeedbackLink";
import Image from "next/image";
import { catalog, contact, developer, plansFor, type Path, type Tool, tools } from "@/lib/seo/catalog";
import { sources, type SourceId } from "@/lib/seo/notes";
import { enPath } from "@/lib/lang";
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

const thaiDate = (day: string) =>
  new Date(day + "T00:00:00Z").toLocaleDateString("th-TH-u-ca-gregory", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Who looks after the page and when its content last changed. */
export function Byline({ path }: { path: Path }) {
  const { modified } = catalog[path];
  return (
    <div className="text-sm text-ink-soft">
      เขียนโดย <Link href="/about" rel="author" className="author underline">ทีมงาน presentmellow</Link>
      {" · อัปเดต "}<time dateTime={modified}>{thaiDate(modified)}</time>
    </div>
  );
}

/** Jump links to the sections of a long page. */
export function Contents({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <nav id="toc" aria-label="สารบัญ" className="table-of-contents">
      <ul className="flex flex-wrap gap-2 text-sm">
        {items.map(([id, label]) => <li key={id}><a href={`#${id}`} className="chip">{label}</a></li>)}
      </ul>
    </nav>
  );
}

const packageFor = (tool: Tool) => (minimumPackage(tool) === "starter" ? "เริ่มส่งได้ฟรีด้วย Starter" : "ส่งด้วย Lover ขึ้นไป");
const names = (list: readonly Tool[], text: (tool: Tool) => string) =>
  list.length === 1 ? text(list[0]) : list.map(tool => `${catalog[`/${tool}`].name}: ${text(tool)}`).join(" · ");

/** The short answer: what it is good for, how it plays and what it takes to send. */
export function Facts({ tools: list }: { tools: readonly Tool[] }) {
  const rows: Questions = [
    ["เหมาะกับ", names(list, tool => toolGuides[tool].bestFor)],
    ["คนรับได้เล่นอะไร", names(list, tool => toolGuides[tool].highlight)],
    ["แพ็กเกจ", names(list, packageFor)],
    ["อายุลิงก์", PACKAGE_IDS.filter(id => list.some(tool => plansFor(tool).includes(id))).map(id => `${PACKAGES[id].name} ${PACKAGES[id].duration}`).join(" · ")],
    ["วิธีส่ง", "ลิงก์หรือ QR ผ่าน LINE ไม่ต้องใช้ที่อยู่ ไม่ต้องโหลดแอป"],
  ];
  return <Summary rows={rows} />;
}

export function Compare({ tools: list, caption }: { tools: readonly Tool[]; caption: string }) {
  return (
    <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
      <DataTable
        caption={caption}
        captionHidden
        roomy
        headClass="bg-butter"
        columns={[{ label: "ของขวัญ" }, { label: "เหมาะกับ" }, { label: "ลูกเล่นเด่น" }, { label: "เริ่มส่งด้วย", nowrap: true }]}
        rows={list.map(tool => ({
          key: tool,
          cells: [
            <Link key="name" href={`/${tool}`} prefetch={false} className="underline">{catalog[`/${tool}`].name}</Link>,
            toolGuides[tool].bestFor,
            toolGuides[tool].highlight,
            minimumPackage(tool) === "starter" ? "Starter (ฟรี)" : "Lover ขึ้นไป",
          ],
        }))}
      />
    </div>
  );
}

/** The share picture of a page, shown as an example with a caption. */
export function Example({ image, alt, caption }: { image: string; alt: string; caption: string }) {
  return (
    <figure className="space-y-2">
      <Image src={image} alt={alt} width={1000} height={650} unoptimized loading="lazy" className="sticker-sm h-auto w-full" />
      <figcaption className="text-center text-sm text-ink-soft">{caption}</figcaption>
    </figure>
  );
}

/** A short summary as term and value. */
export function Summary({ title = "สรุปสั้น ๆ (TL;DR)", rows }: { title?: string; rows: Questions }) {
  return (
    <section id="summary" className="sticker-sm space-y-3 bg-butter/40 p-5">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <dl className="grid gap-x-5 gap-y-2 leading-7 sm:grid-cols-[9rem_1fr]">
        {rows.map(([term, text]) => (
          <div key={term} className="sm:contents">
            <dt className="font-bold">{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** How to make a copied message your own. */
export function WishTips() {
  return (
      <section id="tips" className="scroll-mt-20 space-y-3">
        <h2 className="font-display text-2xl font-bold">เขียนคำอวยพรยังไงให้คนรับประทับใจ?</h2>
        <p className="leading-7">เริ่มจากข้อความที่ใกล้กับความรู้สึกที่สุด แล้วเติมเรื่องที่มีแค่คุณสองคนรู้ แค่ประโยคเดียวก็พอ</p>
        <h3 className="font-bold">ใส่ชื่อที่ใช้เรียกกันจริง</h3>
        <p className="leading-7">เปลี่ยนคำว่า “เธอ” เป็นชื่อเล่น แล้วใช้สรรพนามเดียวกับที่คุยกันทุกวัน</p>
        <h3 className="font-bold">เล่าเรื่องหนึ่งเรื่อง</h3>
        <p className="leading-7">เช่น ร้านที่ไปด้วยกัน วันที่ฝนตก หรือเรื่องที่เขาช่วยไว้ เรื่องเล็ก ๆ จำได้นานกว่าคำสวย ๆ</p>
        <h3 className="font-bold">จบด้วยสิ่งที่จะทำต่อ</h3>
        <p className="leading-7">ชวนไปกินข้าว นัดโทรหา หรือบอกว่าจะเจอกันเมื่อไร คำอวยพรจะไม่จบแค่ในแชต</p>
      </section>
  );
}

export function Sources({ ids }: { ids: readonly SourceId[] }) {
  return (
    <section id="sources" className="space-y-2 text-sm">
      <h2 className="font-display text-lg font-bold">แหล่งข้อมูลอ้างอิง</h2>
      <ul className="list-disc space-y-1 pl-6">
        {ids.map(id => {
          const { name, url, note } = sources[id];
          return <li key={id}><cite className="not-italic"><a href={url} target="_blank" rel="noopener" className="underline">{name}</a></cite> {note}</li>;
        })}
      </ul>
    </section>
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
            <h3>{q}</h3>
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
            id === "starter" ? "ยกเว้นลูกแก้วและต้นไม้ที่โตทุกวัน" : id === "darling" ? "ทุกชนิดยกเว้นห้องนับถอยหลัง" : "ทุกชนิด",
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

function GuideLinks({ path }: { path?: Path }) {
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
        <Link href="/reviews">รีวิวจากผู้ใช้</Link>
        <Link href="/terms">ข้อกำหนดการใช้งาน</Link>
        <Link href="/terms#refund">นโยบายการคืนเงิน</Link>
        <Link href="/privacy">นโยบายความเป็นส่วนตัว</Link>
        <Link href="/about#contact">ติดต่อเรา</Link>
        <a href={contact.profiles[0]} target="_blank" rel="noopener">Instagram</a>
        <a href={(path && enPath(path)) ?? "/en"} hrefLang="en" lang="en">English</a>
      </nav>
    </div>
  );
}

export function SiteFooter({ path }: { path?: Path }) {
  return (
    <footer className="border-t-2 border-dashed border-ink/30 flex flex-col items-center gap-2 px-4 py-6 text-center text-sm text-ink-soft">
      <GuideLinks path={path} />
      <LogoFull width={120} />
      presentmellow · ทำด้วยใจ ส่งด้วยลิงก์
      <p>ผู้พัฒนา: <span lang="en">{developer}</span></p>
    </footer>
  );
}
