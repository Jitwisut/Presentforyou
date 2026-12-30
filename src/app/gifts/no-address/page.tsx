import DataTable from "@/components/DataTable";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import Phrases from "@/components/Phrases";
import { Byline, Contents, Faq, Plans, SiteFooter, Sources, Summary, Trail } from "@/components/seo/Content";
import { Graph } from "@/components/seo/Graph";
import { heading } from "@/lib/seo/catalog";
import { metadataFor } from "@/lib/seo/site";
import { PACKAGES } from "@/lib/packages";

const PATH = "/gifts/no-address";
export const metadata = metadataFor(PATH);

const { starter, lover, forever } = PACKAGES;

const FAQ = [
  ["ส่งของขวัญให้คนที่ไม่รู้ที่อยู่ได้ยังไง?", "ทำได้ 3 วิธีหลัก คือส่งบัตรกำนัลผ่าน LINE GIFT ให้ผู้รับไปแลกที่ร้าน ส่งสินค้าผ่าน LINE GIFT แล้วให้ผู้รับกรอกที่อยู่เอง หรือทำของขวัญดิจิทัลแล้วส่งเป็นลิงก์ เช่น ช่อดอกไม้หรือเค้ก 3D บน presentmellow"],
  ["อยากเซอร์ไพรส์แต่ไม่อยากถามที่อยู่ ใช้วิธีไหนดี?", "ใช้แบบที่ส่งในแชตได้เลย คือบัตรกำนัลหรือของขวัญดิจิทัล เพราะผู้รับไม่ต้องบอกที่อยู่ ถ้าอยากให้ได้กินหรือใช้ของจริงเลือกบัตรกำนัล ถ้าอยากให้ได้อ่านและฟังสิ่งที่คุณทำเองเลือกของขวัญดิจิทัล"],
  ["วันเกิดวันนี้แล้ว ซื้อของขวัญไม่ทัน ส่งอะไรได้บ้าง?", `ส่งบัตรกำนัลในแชต หรือทำเค้กวันเกิด 3D แล้วส่งลิงก์ให้เป่าเทียนได้ภายในวันเดียวกัน ถ้านัดเปิดพร้อมกัน แพ็ก ${starter.name} ที่เปิดได้ ${starter.duration} ก็พอ แต่ถ้าไม่รู้ว่าเขาจะว่างตอนไหน ควรเลือกแพ็กที่ลิงก์อยู่นานกว่า`],
  ["ส่งดอกไม้จริงโดยไม่รู้ที่อยู่ได้ไหม?", "ดอกไม้จริงต้องมีจุดส่ง ถ้าไม่มีที่อยู่บ้าน ลองถามร้านว่าส่งที่ทำงานหรือนัดรับที่ร้านได้ไหม หรือส่งช่อดอกไม้ 3D เป็นลิงก์ไปก่อน แล้วค่อยให้ช่อจริงตอนเจอกัน"],
  ["ส่งของขวัญให้คนที่อยู่ต่างประเทศ แบบไหนง่ายสุด?", "ของขวัญดิจิทัลที่เป็นลิงก์เปิดได้ทุกที่ที่มีอินเทอร์เน็ต จึงไม่ต้องคิดเรื่องค่าส่งหรือศุลกากร ส่วนบัตรกำนัลให้ตรวจก่อนว่าร้านนั้นมีสาขาในประเทศที่ผู้รับอยู่"],
] as const;

const WAYS = [
  ["LINE GIFT แบบบัตรกำนัล", "ไม่ต้องใช้", "บัตรในแชต เอา QR ไปแลกที่ร้าน", "คนที่ชอบกินหรือชอบช็อป", "ดูวันหมดอายุ และมีสาขาใกล้เขาไหม"],
  ["LINE GIFT แบบส่งถึงบ้าน", "ผู้รับกรอกเองได้", "สินค้าจริงส่งถึงบ้าน", "อยากให้ของชิ้นจริงโดยไม่ต้องถามที่อยู่", "ผู้รับรู้ก่อนว่าจะมีของมาส่ง"],
  ["ร้านดอกไม้หรือร้านเค้ก", "ต้องใช้", "ดอกไม้หรือเค้กจริง", "รู้ที่บ้านหรือที่ทำงานของเขา", "ถามรอบส่ง ค่าส่ง และคนรับของ"],
  ["ของขวัญ 3D แบบลิงก์", "ไม่ต้องใช้", "ของขวัญบนหน้าจอที่คุณแต่งเอง", "คนที่อยู่ไกล หรืออยากส่งข้อความและเสียง", "จับต้องไม่ได้ และลิงก์มีวันหมดอายุ"],
] as const;

const H2 = "font-display text-2xl font-bold";

export default function NoAddress() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">
        <Graph path={PATH} faq={FAQ} />
        <Trail path={PATH} />
        <header className="space-y-4">
          <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl"><Phrases>{heading(PATH)}</Phrases></h1>
          <p data-speakable className="leading-7">
            ถ้าไม่รู้ที่อยู่ของผู้รับ ยังส่งของขวัญได้ 3 วิธี คือส่งบัตรกำนัลในแชต ส่งสินค้าแล้วให้ผู้รับกรอกที่อยู่เอง หรือทำของขวัญดิจิทัลแล้วส่งเป็นลิงก์ ส่วนดอกไม้และเค้กจริงจากร้านมักต้องมีที่อยู่ปลายทาง
          </p>
          <Byline path={PATH} />
          <Contents items={[["ways", "เทียบ 4 วิธี"], ["choose", "เลือกตามสถานการณ์"], ["check", "เช็กก่อนส่ง"], ["price", "ราคาของ presentmellow"], ["faq", "คำถามที่พบบ่อย"]]} />
        </header>

        <Summary rows={[
          ["อยากให้ของจริง", "LINE GIFT ผู้รับแลกที่ร้านหรือกรอกที่อยู่เอง"],
          ["อยากให้ของทำเอง", "ของขวัญ 3D ส่งเป็นลิงก์หรือ QR"],
          ["ต้องส่งวันนี้", "บัตรกำนัลในแชต หรือของขวัญ 3D"],
          ["รู้ที่อยู่แล้ว", "ดอกไม้หรือเค้กจริงจากร้านใกล้เขา"],
        ]} />

        <section id="ways" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>ส่งของขวัญออนไลน์แต่ละวิธีต่างกันยังไง?</h2>
          <p className="leading-7">จุดที่ต่างกันมากที่สุดคือต้องใช้ที่อยู่ไหม และผู้รับจะได้อะไรกลับไป</p>
          <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
            <DataTable
              caption="เปรียบเทียบวิธีส่งของขวัญเมื่อไม่รู้ที่อยู่"
              captionHidden
              roomy
              headClass="bg-butter"
              columns={[{ label: "วิธี" }, { label: "ที่อยู่ผู้รับ" }, { label: "ผู้รับได้อะไร" }, { label: "เหมาะเมื่อ" }, { label: "ควรระวัง" }]}
              rows={WAYS.map(row => ({ key: row[0], cells: [...row] }))}
            />
          </div>
          <p className="text-sm leading-6 text-ink-soft">presentmellow เป็นเว็บทำของขวัญ 3D แบบลิงก์ ไม่ได้เกี่ยวข้องกับ LINE GIFT ข้อมูล LINE GIFT มาจากแหล่งอ้างอิงท้ายหน้า โปรดตรวจเงื่อนไขล่าสุดในแอป LINE</p>
        </section>

        <section id="choose" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>เลือกแบบไหนให้เข้ากับสถานการณ์?</h2>
          <h3 className="text-lg font-bold">เพื่อนร่วมงานหรือคนที่ยังไม่สนิท</h3>
          <p className="leading-7">บัตรกำนัลร้านกาแฟหรือขนมใช้ง่ายและไม่ทำให้อีกฝ่ายเกรงใจ ถ้าอยากให้ทั้งทีมเขียนถึงเขาด้วย ทำ<Link href="/gifts/group-card" className="underline">การ์ดอวยพรกลุ่ม</Link>ส่งคู่กันได้</p>
          <h3 className="text-lg font-bold">แฟนหรือเพื่อนสนิทที่อยู่ไกล</h3>
          <p className="leading-7">ถ้าสิ่งที่เขาคิดถึงคือคุณ ลองส่งอะไรที่มีเสียงหรือเรื่องของสองคน เช่น <Link href="/crochet" className="underline">ตุ๊กตาถักอัดเสียง</Link> หรือ<Link href="/ask" className="underline">หนังสือป๊อปอัพใส่รูปคู่</Link> ดูแบบอื่นได้ใน<Link href="/gifts/long-distance" className="underline">ไอเดียสำหรับรักทางไกล</Link></p>
          <h3 className="text-lg font-bold">วันเกิดที่นึกได้ในวันนั้น</h3>
          <p className="leading-7">นัดเวลาสั้น ๆ ในวิดีโอคอล แล้วส่ง<Link href="/cake" className="underline">เค้กวันเกิด 3D</Link> ให้เขาเป่าเทียนผ่านไมค์ จะส่งบัตรกำนัลเค้กจริงตามไปด้วยก็ได้</p>
          <h3 className="text-lg font-bold">แบบไหนไม่ควรเลือก presentmellow?</h3>
          <p className="leading-7">ถ้าคนรับชอบของที่จับต้อง กิน หรือใช้ได้ หรือไม่ค่อยเปิดลิงก์บนมือถือ บัตรกำนัลหรือของจริงน่าจะถูกใจกว่า ของขวัญ 3D ใช้เป็นการ์ดแนบไปกับของจริงได้</p>
        </section>

        <section id="check" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>เช็กอะไรก่อนส่งของขวัญแบบลิงก์?</h2>
          <ul className="list-disc space-y-2 pl-6 leading-7">
            <li><strong>ลิงก์เปิดได้นานแค่ไหน</strong> แต่ละเว็บไม่เท่ากัน ของ presentmellow คือ {starter.name} {starter.duration} {lover.name} {lover.duration} และ {forever.name} {forever.duration} นับจากเวลาเปิดที่คุณตั้ง</li>
            <li><strong>ลองดูก่อนจ่ายได้ไหม</strong> ควรเห็นตัวอย่างจริงก่อน เพราะของขวัญดิจิทัลมักคืนเงินไม่ได้เมื่อเปลี่ยนใจ อ่าน<Link href="/terms#refund" className="underline">นโยบายการคืนเงินของเรา</Link>ได้ก่อนตัดสินใจ</li>
            <li><strong>ผู้รับต้องสมัครหรือโหลดแอปไหม</strong> ยิ่งมีขั้นตอนมาก ยิ่งเสียจังหวะเซอร์ไพรส์ ของ presentmellow เปิดในเบราว์เซอร์ได้โดยไม่ต้องสมัคร</li>
            <li><strong>ใครเปิดลิงก์ได้บ้าง</strong> คนที่ได้ลิงก์ต่อก็อาจเปิดดูได้ จึงไม่ควรใส่ข้อมูลที่ไม่อยากให้คนอื่นเห็น</li>
          </ul>
        </section>

        <section id="price" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>ของขวัญ 3D บน presentmellow ราคาเท่าไร?</h2>
          <p className="leading-7">แต่งและดูตัวอย่างได้ฟรี จ่ายครั้งเดียวต่อของขวัญหนึ่งชิ้นเมื่อเลือกแพ็กแบบชำระเงิน ผู้รับเปิดดูฟรีเสมอ</p>
          <Plans />
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/gifts" className="btn btn-primary">เลือกของขวัญตามโอกาส</Link>
            <Link href="/bouquet" className="btn btn-ghost">จัดช่อดอกไม้ 3D</Link>
          </div>
        </section>

        <Faq items={FAQ} />
        <Sources ids={["lineGift", "lineGiftSteps", "line"]} />
      </main>
      <SiteFooter path={PATH} />
    </>
  );
}
