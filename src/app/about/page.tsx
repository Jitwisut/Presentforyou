import { contact } from "@/lib/seo/catalog";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { GuideLinks, Trail } from "@/components/seo/Content";
import { metadataFor } from "@/lib/seo/site";

export const metadata = metadataFor("/about");
// TODO_SEO_DATA Add the verified operator name, public support channel and social links.
export default function About() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
        <Graph path="/about" />
        <Trail path="/about" />
        <h1 className="font-display text-3xl font-bold">รู้จัก presentmellow</h1>
        <p>presentmellow เป็นเว็บภาษาไทยสำหรับทำของขวัญดิจิทัลส่งให้แฟน เพื่อน ครอบครัว หรือเพื่อนร่วมงาน คุณตกแต่งของขวัญบนหน้าจอแล้วส่งลิงก์หรือ QR ให้คนรับเปิดผ่านเว็บ ไม่มีการจัดส่งสินค้าจริง</p>
        <h2 className="font-display text-2xl font-bold">ทำของขวัญคนเดียวหรือเป็นกลุ่มได้ไหม?</h2>
        <p>คุณทำเองได้ตั้งแต่ต้นจนจบ หรือชวนหลายคนช่วยกัน เช่น ให้เพื่อนในห้องเซ็นการ์ดใบเดียว ให้คนในครอบครัวปักเทียนบนเค้ก หรือให้เพื่อนร่วมทีมเลือกดอกไม้คนละดอกมารวมเป็นช่อ</p>
        <Link href="/gifts" className="btn btn-primary">เลือกของขวัญตามโอกาส</Link>
        <h2 className="font-display text-2xl font-bold">หาคำตอบเรื่องการส่งได้ที่ไหน?</h2>
        <p>ดู <Link href="/#faq" className="underline">คำถามเรื่องเวลาเปิดและการแก้ไข</Link> หรือกลับไปที่ <Link className="underline" href="/my">ของขวัญของฉัน</Link> จากเบราว์เซอร์เดิมเพื่อตรวจสถานะของขวัญ</p>
        {(contact.email || contact.profiles.length > 0) && (
          <section id="contact" className="space-y-2">
            <h2 className="font-display text-xl font-bold">ติดต่อ presentmellow</h2>
            <p>หากชำระเงินแล้ว แจ้งเลขรายการและวันเวลาโอน ไม่ต้องส่งลิงก์ส่วนตัว รหัสผ่าน หรือสลิปในอีเมลแรก</p>
            {contact.email && <a className="block underline" href={`mailto:${contact.email}`}>{contact.email}</a>}
            {contact.profiles.map(url => <a className="block underline" key={url} href={url}>{url}</a>)}
          </section>
        )}
        <GuideLinks />
      </main>
    </>
  );
}
