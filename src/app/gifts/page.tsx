import Thai from "@/components/Thai";
import IdeaCard from "@/components/IdeaCard";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import Phrases from "@/components/Phrases";
import { Byline, Contents, Faq, Sources, GiftComparisonTable, SiteFooter, Plans, Trail } from "@/components/seo/Content";
import { catalog, heading, occasions, type Path } from "@/lib/seo/catalog";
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
          <h1 className="font-display text-3xl font-bold leading-snug sm:text-5xl"><Phrases>{heading("/gifts")}</Phrases></h1>
          <p data-speakable className="max-w-2xl leading-7 text-ink-soft">
            อยากให้คนรับได้ทำอะไรตอนเปิดลิงก์ในแชต LINE? เลือกจาก 10 โอกาสสำคัญ ตั้งแต่เป่าเทียนเค้กวันเกิด การ์ดปีใหม่ เว็บขอเป็นแฟน เว็บง้อแฟน ไปจนถึงช่อดอกไม้รับปริญญาและของขวัญรักทางไกล
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/wishes" className="btn btn-primary">ดูรวมคำอวยพรพร้อมคัดลอก</Link>
            <Link href="/#products" className="btn btn-ghost">ดูของขวัญทั้ง 11 แบบ</Link>
          </div>
          <Byline path="/gifts" />
          <Contents items={[["choose", "เลือกยังไงดี"], ["compare", "เปรียบเทียบทั้ง 11 แบบ"], ["price", "ราคาและอายุลิงก์"], ["faq", "คำถามที่พบบ่อย"]]} />
        </header>

        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {occasions.map((slug, i) => {
            const idea = ideas[slug];
            return (
              <li key={slug}>
                <IdeaCard href={`/gifts/${slug}`} image={idea.image} alt={idea.alt} first={i === 0} color={idea.color}
                  label={catalog[`/gifts/${slug}`].name} heading={idea.heading} />
              </li>
            );
          })}
        </ul>

        <section id="choose" className="sticker-sm scroll-mt-20 space-y-3 bg-butter/40 p-5">
          <h2 className="font-display text-2xl font-bold">เลือกของขวัญออนไลน์ยังไงดี? สรุปสั้น ๆ (TL;DR)</h2>
          <p className="leading-7">เริ่มจากถามตัวเองว่าอยากให้คนรับได้ทำอะไรตอนเปิดลิงก์ แล้วค่อยดูว่าอยากให้ลิงก์อยู่นานแค่ไหน</p>
          <dl className="grid gap-x-5 gap-y-2 leading-7 sm:grid-cols-[11rem_1fr]">
            {([
              ["อยากฉลองพร้อมกัน", "เค้กวันเกิด 3D เป่าเทียนผ่านไมค์ หรือห้องนับถอยหลังที่คำอวยพรกลายเป็นพลุ"],
              ["อยากรวมเพื่อนทั้งกลุ่ม", "การ์ดอวยพร 3D ที่ทุกคนเซ็นใบเดียวกัน หรือโฟโต้บูธที่ถ่ายคนละที่ได้"],
              ["อยากเล่าเรื่องของเรา", "หนังสือบอกรัก 3D ที่ใส่รูปและข้อความทีละหน้า"],
              ["อยากให้หายคิดถึง", "ตุ๊กตาถักที่บีบแล้วได้ยินเสียงคุณ หรือขวดโหลจดหมายที่เปิดได้ทีละใบ"],
            ] as const).map(([term, text]) => (
              <div key={term} className="sm:contents"><dt className="font-bold">{term}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </section>

        <section id="compare" className="scroll-mt-20 space-y-3">
          <h2 className="font-display text-2xl font-bold"><Thai>เปรียบเทียบของขวัญออนไลน์ทั้ง 11 แบบ</Thai></h2>
          <p className="leading-7 text-ink-soft">ตารางสรุปว่าของขวัญชิ้นไหนเหมาะกับโอกาสอะไร ชวนเพื่อนทำร่วมกันได้ไหม และเริ่มต้นส่งฟรีได้หรือเปล่า</p>
          <GiftComparisonTable />
          <p className="leading-7">ยังไม่แน่ใจว่าจะส่งแบบดิจิทัล บัตรกำนัล หรือของจริง? ดู<Link href="/gifts/no-address" className="underline">วิธีส่งของขวัญเมื่อไม่รู้ที่อยู่ เทียบ 4 วิธี</Link></p>
        </section>

        <section id="price" className="scroll-mt-20 space-y-3">
          <h2 className="font-display text-2xl font-bold">อยากให้เปิดของขวัญได้นานแค่ไหน?</h2>
          <p className="leading-7 text-ink-soft">นัดเปิดพร้อมกันภายในหนึ่งชั่วโมงใช้ Starter ได้สำหรับของขวัญพื้นฐาน ยกเว้นลูกแก้วหิมะและต้นไม้ที่โตทุกวัน หากอยากให้กลับมาเปิดซ้ำในวันอื่น เลือกแพ็กเกจตามระยะเวลาที่ต้องการ</p>
          <Plans />
        </section>

        <Faq items={GIFTS_FAQ} />
        <Sources ids={["line", "chrome", "qr"]} />
      </main>
      <SiteFooter path="/gifts" />
    </>
  );
}
