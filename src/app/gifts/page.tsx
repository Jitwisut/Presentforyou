import Thai from "@/components/Thai";
import Image from "next/image";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { Faq, GiftComparisonTable, SiteFooter, Plans, Trail } from "@/components/seo/Content";
import { catalog, occasions, type Path } from "@/lib/seo/catalog";
import { ideas } from "@/lib/seo/ideas";
import { metadataFor } from "@/lib/seo/site";

export const metadata = metadataFor("/gifts");

const GIFTS_FAQ = [
  ["เลือกของขวัญออนไลน์ให้แฟนหรือเพื่อนแบบไหนดี?", "ถ้าเป็นวันเกิดแนะนำเค้ก 3D เป่าเทียนผ่านไมค์ ถ้าเป็นวันครบรอบ บอกรัก หรือขอเป็นแฟนแนะนำหนังสือป๊อปอัพ 3D ถ้าเป็นรักทางไกลแนะนำตุ๊กตาถักอัดเสียงหรือปลูกต้นไม้ 7 วัน และถ้าเป็นปีใหม่ อำลา หรือรับปริญญาแนะนำการ์ดกลุ่ม 3D หรือช่อดอกไม้"],
  ["ของขวัญออนไลน์บน presentmellow ส่งฟรีได้กี่แบบ?", "ส่งฟรีได้ 9 แบบด้วยแพ็ก Starter (ลิงก์เปิดได้ 1 ชั่วโมง) ได้แก่ ช่อดอกไม้ เค้ก การ์ด โฟโต้บูธ ตุ๊กตาถัก หนังสือบอกรัก ขวดโหลเปิดเมื่อ… ต้นคริสต์มาส และห้องนับถอยหลัง ส่วนลูกแก้วหิมะและต้นไม้ที่โตทุกวันแต่งฟรีและส่งได้ด้วย Lover หรือ Forever"],
  ["ไม่รู้ที่อยู่ของคนรับ ส่งของขวัญออนไลน์ผ่าน LINE ได้ไหม?", "ได้ ของขวัญทุกชิ้นเป็นดิจิทัล 3D ส่งเป็นลิงก์หรือ QR ผ่านแชต LINE หรือแชตใดก็ได้โดยไม่ต้องขอที่อยู่และไม่มีการจัดส่งทางไปรษณีย์"],
] as const;

const OCCASION_PATHS = occasions.map(o => `/gifts/${o}` as Path);

export default function Gifts() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
        <Graph
          path="/gifts"
          faq={GIFTS_FAQ}
          list={OCCASION_PATHS}
          listName="ไอเดียของขวัญออนไลน์ 3D ตามโอกาส"
        />
        <Trail path="/gifts" />
        <header className="space-y-4">
          <h1 className="font-display text-3xl font-bold leading-snug sm:text-5xl">ไอเดียของขวัญออนไลน์ 3D เลือกตามโอกาส</h1>
          <p data-speakable className="max-w-2xl leading-7 text-ink-soft">
            อยากให้คนรับได้ทำอะไรตอนเปิดลิงก์ในแชต LINE? เลือกจาก 10 โอกาสสำคัญ ตั้งแต่เป่าเทียนเค้กวันเกิด การ์ดปีใหม่ เว็บขอเป็นแฟน เว็บง้อแฟน ไปจนถึงช่อดอกไม้รับปริญญาและของขวัญรักทางไกล
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/wishes" className="btn btn-primary">ดูรวมคำอวยพรพร้อมคัดลอก</Link>
            <Link href="/#products" className="btn btn-ghost">ดูของขวัญทั้ง 11 แบบ</Link>
          </div>
        </header>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {occasions.map((slug, i) => {
            const idea = ideas[slug];
            return (
              <li key={slug}>
                <Link href={`/gifts/${slug}`} className={`sticker flex h-full flex-col p-5 transition hover:-translate-y-1 ${idea.color}`}>
                  <Image
                    src={idea.image}
                    alt={idea.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    width={144}
                    height={144}
                    className="mx-auto mb-4 size-36 object-contain"
                    unoptimized
                  />
                  <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">{catalog[`/gifts/${slug}`].name}</span>
                  <h2 className="mt-1 font-display text-xl font-bold"><Thai>{idea.heading}</Thai></h2>
                </Link>
              </li>
            );
          })}
        </ul>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold"><Thai>เปรียบเทียบของขวัญออนไลน์ทั้ง 11 แบบ</Thai></h2>
          <p className="leading-7 text-ink-soft">ตารางสรุปว่าของขวัญชิ้นไหนเหมาะกับโอกาสอะไร ชวนเพื่อนทำร่วมกันได้ไหม และเริ่มต้นส่งฟรีได้หรือเปล่า</p>
          <GiftComparisonTable />
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold"><Thai>อยากให้เปิดของขวัญได้นานแค่ไหน?</Thai></h2>
          <p className="leading-7 text-ink-soft">นัดเปิดพร้อมกันภายในหนึ่งชั่วโมงใช้ Starter ได้สำหรับของขวัญพื้นฐาน ยกเว้นลูกแก้วหิมะและต้นไม้ที่โตทุกวัน หากอยากให้กลับมาเปิดซ้ำในวันอื่น เลือกแพ็กเกจตามระยะเวลาที่ต้องการ</p>
          <Plans />
        </section>

        <Faq items={GIFTS_FAQ} />
      </main>
      <SiteFooter />
    </>
  );
}
