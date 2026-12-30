import PackagePrice from "@/components/PackagePrice";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { SiteFooter, Trail } from "@/components/seo/Content";
import { Graph } from "@/components/seo/Graph";
import { FREE_DRAFT_DAYS, KEEP_DAYS, PACKAGES, PACKAGE_IDS } from "@/lib/packages";
import { catalog, contact } from "@/lib/seo/catalog";
import { refund } from "@/lib/seo/refund";
import { metadataFor } from "@/lib/seo/site";

export const metadata = metadataFor("/terms");
const terms = catalog["/terms"];
const modified = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" }).format(new Date(terms.modified));

const sections = [
  {
    id: "accounts", title: "บัญชีและการเข้าสู่ระบบ",
    body: <>
      <p>คุณเริ่มทำของขวัญในฐานะผู้เยี่ยมชมได้ หากใช้แบบนี้ ให้กลับมาจัดการของขวัญในเบราว์เซอร์เดิม การล้างข้อมูลหรือเปลี่ยนเครื่องอาจทำให้คุณเข้าถึงของขวัญเดิมไม่ได้</p>
      <p>หากต้องการใช้งานข้ามเครื่อง ให้เข้าสู่ระบบและใช้บัญชีเดิมทุกครั้ง เก็บรหัสผ่านและรหัสยืนยันไว้เป็นความลับ และออกจากระบบเมื่อใช้เครื่องร่วมกับผู้อื่น</p>
      <p>เมื่อเลือก LINE หรือ Google ให้ตรวจสอบข้อมูลที่ขอเข้าถึงก่อนกดยืนยัน การยืนยันตัวตนเป็นไปตามขั้นตอนของผู้ให้บริการนั้น หากใช้ LINE ครั้งแรก ควรเตรียมโทรศัพท์ที่มีแอป LINE ไว้สำหรับยืนยันตัวตน</p>
    </>,
  },
  {
    id: "content", title: "สิทธิในข้อความ รูป เสียง และวิดีโอ",
    body: <>
      <p>ใช้เฉพาะเนื้อหาที่คุณสร้างเองหรือมีสิทธิใช้และแบ่งปัน ขออนุญาตเจ้าของภาพหรือเสียงก่อนนำมาใช้ โดยเฉพาะเมื่อบันทึกปฏิกิริยาของผู้รับหรือเผยแพร่ผลงานต่อสาธารณะ</p>
      <p>สิทธิในเนื้อหายังคงเป็นของเจ้าของเดิม เมื่อส่งเนื้อหาเข้าระบบ คุณอนุญาตให้ presentmellow จัดเก็บ ประมวลผล และแสดงเนื้อหาเท่าที่จำเป็นเพื่อให้บริการตามที่คุณเลือก เช่น แสดงคำอวยพรของเพื่อนบนการ์ดใบเดียวกัน</p>
    </>,
  },
  {
    id: "sharing", title: "การแชร์ลิงก์และการเปิดดู",
    body: <>
      <p>ใครก็ตามที่ได้รับลิงก์หรือ QR อาจเปิดของขวัญได้ในช่วงที่ลิงก์ใช้งานอยู่ แม้คุณจะส่งให้เพียงคนเดียว โปรดตรวจผู้รับก่อนส่ง และอย่าส่งต่อของขวัญส่วนตัวของคนอื่นโดยไม่ได้รับอนุญาต</p>
      <p>ลิงก์ชวนเพื่อนร่วมทำเปิดให้ผู้อื่นเพิ่มเนื้อหาได้ ให้ส่งแยกจากลิงก์สำหรับผู้รับ หากคุณเลือกลงผลงานใน <Link href="/cake/showcase" className="underline">ตู้โชว์เค้ก</Link> ผู้เข้าชมทั่วไปจะเห็นผลงานที่เผยแพร่ได้</p>
    </>,
  },
  {
    id: "payment", title: "ราคา การชำระเงิน และอายุลิงก์",
    body: <>
      <p>แพ็กเกจคิดราคาต่อของขวัญหนึ่งชิ้น จ่ายหนึ่งครั้งใช้ส่งได้หนึ่งชิ้นและย้ายไปชิ้นอื่นไม่ได้ ผู้รับเปิดดูฟรี อายุลิงก์เริ่มนับเมื่อถึงเวลาเปิดที่กำหนด แม้ผู้รับจะยังไม่ได้เปิดดู เมื่อหมดอายุจะเปิดผ่านลิงก์เดิมไม่ได้</p>
      <p>หลังส่งแล้วยังอัปเกรดของขวัญเป็น Lover หรือ Forever ได้จากหน้า <Link href="/my" className="underline">ของขวัญของฉัน</Link> จนถึง {KEEP_DAYS} วันหลังลิงก์หมดอายุ ผู้รับใช้ลิงก์เดิม และอายุลิงก์นับใหม่จากเวลาที่ปลดล็อก หรือจากเวลาเปิดหากยังไม่ถึงกำหนด ของขวัญที่ชำระเป็น Lover หรือ Darling แล้วเปลี่ยนเป็น Forever โดยจ่ายเฉพาะส่วนต่าง ส่วน Darling เลือกได้ก่อนส่งเท่านั้น เพราะต้องใส่ของขวัญซ่อนก่อน</p>
      <ul className="divide-y divide-ink/15 rounded-2xl bg-lilac/40 px-4">
        {PACKAGE_IDS.map(id => {
          const plan = PACKAGES[id];
          return (
            <li key={id} className="flex flex-wrap justify-between gap-x-3 py-2.5">
              <strong>{plan.name}</strong>
              <span><PackagePrice regular price={plan.price} /> · เปิดได้ {plan.duration}</span>
            </li>
          );
        })}
      </ul>
      <p>บางแบบ ของขวัญซ่อน หรือของตกแต่งบางชิ้นต้องใช้แพ็กเกจที่กำหนดไว้ หากอยู่ในช่วงส่งฟรี ไม่ต้องโอนเงิน แต่ต้องส่งของขวัญภายใน {FREE_DRAFT_DAYS} วันหลังช่วงส่งฟรีจบ หากมีค่าใช้จ่าย ให้ตรวจสอบ <Link href="/#pricing" className="underline">รายละเอียดแพ็กเกจ</Link> ยอดเงิน ชื่อผู้รับเงิน และเวลาที่ต้องชำระก่อนโอนผ่านพร้อมเพย์ แล้วส่งสลิปให้ระบบตรวจสอบ</p>
      <p>ถ้าโอนแล้วแต่ยังไม่ปลดล็อก อย่าโอนซ้ำ เก็บสลิปและเลขรายการไว้ ตรวจข้อความแจ้งผลในเบราว์เซอร์เดิม และอย่าเผยแพร่สลิปในพื้นที่สาธารณะ ข้อกำหนดนี้ไม่ตัดสิทธิของผู้บริโภคตามกฎหมายที่ใช้บังคับ</p>
    </>,
  },
  {
    id: "refund", title: "นโยบายการคืนเงิน",
    body: <>
      <ol className="list-decimal space-y-2 pl-6 marker:font-bold">
        {refund.th.map(item => <li key={item}>{item}</li>)}
      </ol>
      <p>ขอคืนเงินทางอีเมล <a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a> โดยแนบสลิปและใช้เลขรายการที่แสดงตอนชำระเงินเป็นเลขอ้างอิง หากปิดหน้าชำระเงินไปแล้ว ให้กด “โอนแล้ว? ตรวจรายการเดิม” ในหน้า <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
      <p><Link href="/en/about#refund" hrefLang="en" lang="en" className="underline">Read the refund policy in English</Link></p>
    </>,
  },
  {
    id: "conduct", title: "การใช้งานที่ห้ามและการรายงาน",
    body: <>
      <p>ห้ามใช้บริการเพื่อแอบอ้างบุคคลอื่น หลอกให้โอนเงิน คุกคาม เผยแพร่ข้อมูลส่วนตัวโดยไม่ได้รับอนุญาต หรือละเมิดสิทธิของผู้อื่น ห้ามใช้สลิปปลอม เข้าถึงบัญชีผู้อื่นโดยไม่มีสิทธิ หรือรบกวนการทำงานของระบบ</p>
      <p>หากพบผลงานที่ไม่เหมาะสมในตู้โชว์เค้ก ให้ใช้ปุ่มรายงานที่ผลงานนั้น ผู้ดูแลอาจซ่อนผลงานระหว่างตรวจสอบและนำกลับมาแสดงเมื่อตรวจสอบแล้ว</p>
    </>,
  },
  {
    id: "manage", title: "การแก้ไขและลบของขวัญ",
    body: <>
      <p>เปิดหน้า <Link href="/my" className="underline">ของขวัญของฉัน</Link> เพื่อดูสถานะและแก้ไขก่อนผู้รับเปิด หลังเปิดแล้วจะแก้ไขชิ้นเดิมไม่ได้ หากลบของขวัญ ลิงก์เดิมจะใช้ไม่ได้และคุณจะกู้คืนชิ้นนั้นไม่ได้</p>
      <p>การลบไม่สามารถเรียกคืนสำเนาที่ผู้อื่นบันทึกไว้ได้ และวันหมดอายุของลิงก์ไม่ได้ระบุวันลบไฟล์ออกจากระบบ อ่านเพิ่มเติมเรื่อง <Link href="/privacy" className="underline">การดูแลข้อมูลและลิงก์ส่วนตัว</Link></p>
    </>,
  },
];

export default function TermsPage() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
        <Graph path="/terms" />
        <Trail path="/terms" />
        <article className="mt-6">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{terms.name}</h1>
          <p className="mt-2 text-sm text-ink-soft"><span lang="en">Terms of Use</span> · ปรับปรุงล่าสุด <time dateTime={terms.modified}>{modified}</time></p>
          <p className="mt-5 max-w-3xl leading-8">presentmellow ให้คุณสร้างของขวัญดิจิทัลแล้วส่งผ่านลิงก์หรือ QR โดยไม่มีการจัดส่งสิ่งของทางไปรษณีย์ ข้อกำหนดนี้ใช้กับผู้สร้าง ผู้ร่วมทำ และผู้รับ โปรดอ่านก่อนใช้บริการ หากไม่ยอมรับข้อกำหนด กรุณางดใช้บริการ</p>
          <div className="mt-8 grid items-start gap-7 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <nav aria-label="สารบัญข้อกำหนด" className="sticker-sm bg-butter p-4 lg:sticky lg:top-24">
              <p className="mb-2 font-display text-lg font-bold">ในหน้านี้</p>
              <ol className="list-decimal pl-5 text-sm">
                {sections.map(({ id, title }) => (
                  <li key={id}><a className="flex min-h-11 items-center hover:underline" href={`#${id}`}>{title}</a></li>
                ))}
                <li><a className="flex min-h-11 items-center hover:underline" href="#faq">คำถามที่พบบ่อย</a></li>
              </ol>
            </nav>
            <div className="sticker divide-y divide-ink/15 bg-white px-5 leading-8 sm:px-8">
              {sections.map(({ id, title, body }, index) => (
                <section key={id} id={id} className="scroll-mt-20 space-y-3 py-6">
                  <h2 className="font-display text-xl font-bold">{index + 1}. {title}</h2>
                  {body}
                </section>
              ))}
              <section id="faq" className="scroll-mt-20 py-6">
                <h2 className="font-display text-xl font-bold">คำถามที่พบบ่อย</h2>
                <h3 className="mt-4 font-bold">ต้องมีบัญชี LINE เพื่อรับของขวัญไหม?</h3>
                <p>ไม่ต้องมีบัญชี LINE ผู้รับเปิดลิงก์ผ่านเว็บเบราว์เซอร์ได้เมื่อถึงเวลาเปิด โดยไม่ต้องสมัครสมาชิก presentmellow</p>
                <h3 className="mt-4 font-bold">ถ้าผู้รับเปิดช้า อายุลิงก์จะเลื่อนออกไปไหม?</h3>
                <p>ไม่เลื่อน เช่น หากตั้งเวลาเปิดแพ็กเกจ Starter ไว้ตอน 18.00 น. ลิงก์จะหมดอายุตอน 19.00 น. แม้ผู้รับจะเพิ่งเปิดตอน 18.45 น. หากอยากเก็บไว้นานขึ้น ผู้ส่งอัปเกรดได้จากหน้าของขวัญของฉันโดยใช้ลิงก์เดิม</p>
                {contact.email && <p className="mt-4">สอบถามเรื่องข้อกำหนดได้ที่ <a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a></p>}
              </section>
            </div>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
