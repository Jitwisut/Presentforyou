import Thai from "@/components/Thai";
import { contact, developer, tools, catalog } from "@/lib/seo/catalog";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { LatestReviews } from "@/components/reviews/ReviewList";
import { Graph } from "@/components/seo/Graph";
import { Byline, Faq, SiteFooter, Plans, Sources, Summary, Trail } from "@/components/seo/Content";
import { metadataFor } from "@/lib/seo/site";

export const metadata = metadataFor("/about");
export const revalidate = 600;

const ABOUT_FAQ = [
  ["presentmellow คือเว็บอะไร?", "presentmellow คือเว็บภาษาไทยสำหรับสร้างของขวัญดิจิทัลแบบ 3D ด้วยตัวเอง เช่น ช่อดอกไม้ เค้กวันเกิดเป่าเทียน การ์ดพับ หนังสือบอกรัก โฟโต้บูธ และตุ๊กตาถักอัดเสียง แล้วส่งเป็นลิงก์หรือ QR ผ่าน LINE ให้ผู้รับเปิดเล่นบนเว็บได้ฟรี โดยไม่มีการจัดส่งสิ่งของจริง"],
  ["ผู้รับต้องโหลดแอปหรือสมัครสมาชิกก่อนเปิดของขวัญไหม?", "ไม่ต้องโหลดแอปและไม่ต้องสมัครสมาชิก ผู้รับแตะลิงก์ในแชต LINE หรือสแกน QR เพื่อเปิดดูและเล่นกับของขวัญบนเบราว์เซอร์มือถือหรือคอมพิวเตอร์ได้ทันที"],
  ["presentmellow มีของขวัญฟรีไหม และราคาแพ็กเกจเป็นอย่างไร?", "แต่งและดูตัวอย่างได้ฟรีทุกชิ้น สำหรับของขวัญพื้นฐาน 9 แบบส่งฟรีได้ด้วยแพ็ก Starter (ลิงก์เปิดได้ 1 ชั่วโมง) ส่วนแพ็ก Lover (15 วัน) Darling (30 วัน) และ Forever (1 ปี) ใช้ขยายอายุลิงก์และปลดล็อกลูกแก้วหิมะ ต้นไม้ที่โตทุกวัน และของตกแต่งพิเศษ"],
  ["ติดต่อทีมงาน presentmellow ได้ทางไหน?", "ติดต่อสอบถามปัญหาการใช้งานหรือเรื่องการชำระเงินได้ที่อีเมล presentmellow@gmail.com และติดตามอัปเดตของขวัญใหม่ได้ที่ Instagram @presentmellow"],
] as const;

export default function About() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
        <Graph path="/about" faq={ABOUT_FAQ} />
        <Trail path="/about" />
        <h1 className="font-display text-3xl font-bold">รู้จัก presentmellow เว็บทำของขวัญออนไลน์ 3D</h1>
        <p data-speakable className="leading-7">
          <strong>presentmellow</strong> เป็นแพลตฟอร์มภาษาไทยสำหรับทำของขวัญดิจิทัล 3D ให้แฟน เพื่อน ครอบครัว และเพื่อนร่วมงาน
          คุณออกแบบของขวัญเองบนหน้าจอ ใส่รูป ข้อความ หรือเสียงพูด แล้วส่งเป็นลิงก์หรือ QR Code ผ่าน LINE ให้คนรับเปิดเล่นบนเว็บได้ฟรีโดยไม่ต้องใช้ที่อยู่และไม่มีการจัดส่งสินค้าจริง
        </p>

        <Byline path="/about" />

        <Summary rows={[
          ["คืออะไร", "เว็บทำของขวัญดิจิทัล 3D แล้วส่งเป็นลิงก์หรือ QR"],
          ["มีกี่แบบ", "11 แบบ ส่งฟรีได้ 9 แบบด้วย Starter"],
          ["คนรับต้องทำอะไร", "แตะลิงก์แล้วเปิดในเบราว์เซอร์ ไม่ต้องโหลดแอปหรือสมัครสมาชิก"],
          ["ไม่ได้ทำอะไร", "ไม่มีการจัดส่งสิ่งของจริง และไม่มีค่าบริการรายเดือน"],
        ]} />

        <section id="team" className="scroll-mt-20 space-y-2">
          <h2 className="font-display text-2xl font-bold">ใครอยู่เบื้องหลัง presentmellow?</h2>
          <p className="leading-7">ทีมงาน presentmellow (<span lang="en">{developer}</span>) เป็นผู้พัฒนาเครื่องมือทำของขวัญทั้ง 11 แบบ ดูแลเนื้อหาบนเว็บ และตอบคำถามผ่านอีเมลฝ่ายช่วยเหลือ</p>
        </section>

        <section className="sticker-sm bg-white p-5 space-y-3">
          <h2 className="font-display text-2xl font-bold"><Thai>ของขวัญทั้ง 11 แบบที่ทำได้บน presentmellow</Thai></h2>
          <p className="text-sm text-ink-soft">เลือกทำคนเดียวหรือชวนเพื่อนหลายคนช่วยกันทำในลิงก์เดียวได้ (เช่น การ์ดกลุ่ม ช่อดอกไม้กลุ่ม ปักเทียนเค้กร่วมกัน และโฟโต้บูธออนไลน์)</p>
          <ul className="grid grid-cols-2 gap-x-3">
            {tools.map(tool => (
              <li key={tool}>
                <Link href={`/${tool}`} className="flex min-h-11 items-center underline font-medium">{catalog[`/${tool}`].name}</Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/gifts" className="btn btn-primary">เลือกของขวัญตามโอกาส</Link>
            <Link href="/wishes" className="btn btn-ghost">ดูรวมคำอวยพรพร้อมคัดลอก</Link>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold">แพ็กเกจและอายุลิงก์ของ presentmellow</h2>
          <p className="leading-7">ผู้สร้างเลือกแพ็กเกจแบบจ่ายครั้งเดียวต่อชิ้น (ไม่มีรายเดือน) โดยเริ่มส่งฟรีได้ด้วย Starter และผู้รับเปิดดูฟรีเสมอ</p>
          <Plans />
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-bold"><Thai>หาคำตอบและจัดการของขวัญที่ส่งแล้ว</Thai></h2>
          <p className="leading-7">ดู <Link href="/#faq" className="underline">คำถามเรื่องเวลาเปิดและการแก้ไข</Link> อ่าน <Link href="/terms" className="underline">ข้อกำหนดการใช้งาน</Link> และ <Link href="/privacy" className="underline">นโยบายความเป็นส่วนตัว</Link> หรือไปที่ <Link className="underline" href="/my">ของขวัญของฉัน</Link> จากเบราว์เซอร์เดิมเพื่อตรวจสถานะของขวัญ</p>
        </section>

        {(contact.email || contact.profiles.length > 0) && (
          <section id="contact" className="sticker-sm bg-butter/60 p-5 space-y-2">
            <h2 className="font-display text-xl font-bold">ช่องทางติดต่อและโซเชียลทางการของ presentmellow</h2>
            <p className="text-sm leading-6">หากชำระเงินแล้วหรือพบปัญหาการใช้งาน แจ้งเลขรายการและวันเวลาโอนทางอีเมลด้านล่าง (ไม่ต้องส่งลิงก์ส่วนตัว รหัสผ่าน หรือสลิปในอีเมลแรก) หากต้องการขอคืนเงิน ให้แนบสลิปมาด้วยตาม <Link href="/terms#refund" className="underline">นโยบายการคืนเงิน</Link></p>
            {contact.email && (
              <p>อีเมลฝ่ายช่วยเหลือ: <a className="underline font-semibold" href={`mailto:${contact.email}`}>{contact.email}</a></p>
            )}
            {contact.profiles.map(url => (
              <p key={url}>
                Instagram ทางการ:{" "}
                <a className="underline font-semibold [overflow-wrap:anywhere]" href={url} target="_blank" rel="noopener noreferrer">
                  @presentmellow ({url})
                </a>
              </p>
            ))}
          </section>
        )}

        <LatestReviews />
        <Faq items={ABOUT_FAQ} />
        <Sources ids={["line", "chrome", "apple"]} />
      </main>
      <SiteFooter path="/about" />
    </>
  );
}
