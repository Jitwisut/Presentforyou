import IdeaCard from "@/components/IdeaCard";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import Phrases from "@/components/Phrases";
import { Byline, Compare, Faq, SiteFooter, Sources, Summary, Trail, WishTips } from "@/components/seo/Content";
import { catalog, heading, wishCategories, type Path } from "@/lib/seo/catalog";
import { wishCount, wishes } from "@/lib/seo/wishes";
import { metadataFor } from "@/lib/seo/site";

export const metadata = metadataFor("/wishes");

const WISHES_FAQ = [
  ["คัดลอกคำอวยพรจากหน้านี้ไปใช้ฟรีได้เลยไหม?", "ใช้ได้ฟรีทันที กดปุ่มคัดลอกใต้ข้อความที่ชอบแล้วนำไปวางในแชต LINE หรือนำไปใส่ในเค้กวันเกิด 3D การ์ดอวยพร 3D ช่อดอกไม้ หรือหนังสือบอกรักบน presentmellow"],
  ["อยากปรับข้อความให้ดูเป็นตัวเองมากขึ้นควรแก้ตรงไหน?", "ลองใส่ชื่อเล่นของคนรับ เปลี่ยนสรรพนามให้ตรงกับที่ใช้คุยกันจริง และเติมเรื่องเล็ก ๆ ที่เคยทำร่วมกันสักหนึ่งประโยค ข้อความจะอ่านแล้วซึ้งและอบอุ่นขึ้นทันที"],
  ["ส่งข้อความพร้อมของขวัญ 3D ผ่าน LINE ต้องเสียเงินไหม?", "แต่งและส่งฟรีได้สำหรับของขวัญพื้นฐาน 9 แบบด้วยแพ็ก Starter (ลิงก์เปิดได้ 1 ชั่วโมง) หรือเลือก Lover (15 วัน) และ Forever (1 ปี) เพื่อเก็บไว้เปิดอ่านย้อนหลังได้นานขึ้น"],
] as const;

const WISH_PATHS = wishCategories.map(w => `/wishes/${w}` as Path);

export default function WishesIndex() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
        <Graph
          path="/wishes"
          faq={WISHES_FAQ}
          list={WISH_PATHS}
          listName="รวมหมวดคำอวยพรและข้อความภาษาไทยบน presentmellow"
        />
        <Trail path="/wishes" />
        <header className="space-y-4">
          <h1 className="font-display text-3xl font-bold leading-snug sm:text-5xl"><Phrases>{heading("/wishes")}</Phrases></h1>
          <p data-speakable className="max-w-2xl leading-7 text-ink-soft">
            รวมคำอวยพรวันเกิด ปีใหม่ วันครบรอบ ข้อความง้อแฟน บอกรักวาเลนไทน์ วันครู และแสดงความยินดีรับปริญญาที่คัดเขียนอย่างเป็นธรรมชาติ กดคัดลอกในคลิกเดียวแล้วนำไปใส่ของขวัญ 3D ส่งเป็นลิงก์ผ่าน LINE ได้ทันที
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/gifts" className="btn btn-primary">เลือกของขวัญตามโอกาส</Link>
            <Link href="/card" prefetch={false} className="btn btn-ghost">ทำการ์ดอวยพร 3D ฟรี</Link>
          </div>
          <Byline path="/wishes" />
        </header>

        <Summary rows={[
          ["มีกี่หมวด", `${wishCategories.length} หมวด รวม ${wishCategories.reduce((sum, slug) => sum + wishCount(slug), 0)} ข้อความ`],
          ["วิธีใช้", "เลือกหมวด กดคัดลอก แล้วเปลี่ยนชื่อและเรื่องให้เป็นของคุณ"],
          ["ส่งที่ไหนได้", "แชต LINE, Instagram หรือใส่ในของขวัญ 3D"],
          ["ค่าใช้จ่าย", "คัดลอกข้อความไปใช้ได้ฟรี"],
        ]} />

        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {wishCategories.map((slug, i) => {
            const item = wishes[slug];
            return (
              <li key={slug}>
                <IdeaCard href={`/wishes/${slug}`} image={item.image} alt={item.alt} first={i === 0} size="sm:size-32" color={item.color}
                  label={`${catalog[`/wishes/${slug}`].name} · ${wishCount(slug)} ข้อความ`} heading={item.heading} />
              </li>
            );
          })}
        </ul>

        <WishTips />
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold">ใส่คำอวยพรในของขวัญแบบไหนดี?</h2>
          <p className="leading-7">คำสั้นเหมาะกับการ์ดและช่อดอกไม้ เรื่องยาวเหมาะกับหนังสือบอกรัก ส่วนจดหมายหลายฉบับใส่ขวดโหลได้</p>
          <Compare tools={["card", "bouquet", "ask", "jar"]} caption="เปรียบเทียบของขวัญสำหรับใส่คำอวยพร" />
        </section>

        <Faq items={WISHES_FAQ} />
        <Sources ids={["line", "birthday", "newYear"]} />
      </main>
      <SiteFooter />
    </>
  );
}
