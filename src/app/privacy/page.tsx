import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { GuideLinks, Trail } from "@/components/seo/Content";
import { metadataFor } from "@/lib/seo/site";

// TODO_SEO_DATA Publish the full privacy notice after operator, retention,
// processors, rights request process and contact details have been verified.
export const metadata = metadataFor("/privacy");
export default function Sharing() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8">
        <Graph path="/privacy" />
        <Trail path="/privacy" />
        <h1 className="font-display text-3xl font-bold">ดูแลข้อมูลและลิงก์ของขวัญ</h1>
        <p>ของขวัญอาจมีชื่อ รูป เสียง หรือข้อความถึงผู้รับโดยตรง ส่งลิงก์หรือ QR ในแชตที่ไว้ใจได้ คนที่ได้ลิงก์ต่ออาจเปิดดูเนื้อหาได้ในช่วงที่ลิงก์ใช้งานอยู่</p>
        <h2 className="font-display text-xl font-bold">ก่อนส่งควรตรวจอะไร?</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>เลือกภาพและเสียงที่เจ้าของยินดีให้ใช้ ตัดข้อมูลอย่างที่อยู่หรือเบอร์โทรออกจากรูป</li>
          <li>แยกลิงก์ชวนเพื่อนร่วมทำออกจากลิงก์ที่ให้คนรับเปิดของขวัญ</li>
          <li>ตรวจชื่อผู้รับและเวลาเปิดอีกครั้ง เมื่อผู้รับเปิดแล้วจะแก้ไขของขวัญชิ้นเดิมไม่ได้</li>
        </ul>
        <h2 className="font-display text-xl font-bold">กลับมาจัดการของขวัญอย่างไร?</h2>
        <p>เปิดหน้า <Link href="/my" className="underline">ของขวัญของฉัน</Link> บนเบราว์เซอร์เดิมเพื่อตรวจสถานะหรือลบของขวัญ การล้างข้อมูลเบราว์เซอร์อาจทำให้กลับมาจัดการชิ้นเดิมไม่ได้ หากลบของขวัญแล้ว ลิงก์เดิมจะใช้ไม่ได้</p>
        <p>อายุลิงก์ระบุช่วงที่ผู้รับเปิดดูได้เท่านั้น ข้อมูลนี้ไม่ได้ระบุวันลบไฟล์ออกจากระบบ</p>
        <p>หากเปลี่ยนเครื่อง ให้เข้าสู่ระบบด้วยบัญชีเดิม หากเข้าถึงไม่ได้ <Link className="underline" href="/about#contact">ติดต่อฝ่ายช่วยเหลือ</Link> แจ้งประเภทของขวัญและวันที่สร้างเพื่อเริ่มตรวจสอบความเป็นเจ้าของ อย่าส่งรหัสผ่านหรือลิงก์ส่วนตัว</p>
        <GuideLinks />
      </main>
    </>
  );
}
