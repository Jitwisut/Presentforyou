import Header from "@/components/Header";
import Link from "@/components/FeedbackLink";
import { Byline, Compare, Faq, SiteFooter, Sources, Trail } from "@/components/seo/Content";
import { Graph } from "@/components/seo/Graph";
import { metadataFor } from "@/lib/seo/site";
import Showcase from "@/components/cake/Showcase";

export const metadata = metadataFor("/cake/showcase");

const SHOWCASE_FAQ = [
  ["เค้กในตู้โชว์เค้กมาจากไหน?", "มาจากเค้กวันเกิด 3D ที่ผู้สร้างเลือกกดเผยแพร่ผลงานไว้ในตู้โชว์เพื่อให้คนอื่นได้ดูเป็นไอเดียในการแต่งเค้ก"],
  ["สามารถนำแบบในตู้โชว์ไปแต่งเป็นเค้กของตัวเองได้ไหม?", "สามารถดูโทนสีครีม รูปทรง และของตกแต่งที่ชอบเป็นแรงบันดาลใจ แล้วกดเริ่มทำเค้กวันเกิด 3D ของคุณเองได้ฟรีที่หน้าแต่งเค้ก"],
  ["ถ้าฉันทำเค้กส่งให้แฟน เค้กจะโผล่ในตู้โชว์อัตโนมัติไหม?", "ไม่โผล่อัตโนมัติ เค้กที่ส่งให้แฟนหรือเพื่อนจะเป็นลิงก์ส่วนตัวเท่านั้น จะแสดงในตู้โชว์เฉพาะเมื่อคุณเลือกเผยแพร่เอง"],
] as const;

export default function ShowcasePage() {
  return (
    <>
      <Graph path="/cake/showcase" faq={SHOWCASE_FAQ} />
      <Header compact container="max-w-5xl px-4" />
      <main id="main-content" tabIndex={-1}>
        <Showcase />
        <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
          <Trail path="/cake/showcase" />
          <h2 className="font-display text-2xl font-bold">หาไอเดียแต่งเค้กวันเกิด 3D อย่างไร?</h2>
          <p data-speakable className="leading-7">
            เริ่มจากเลือกโทนสีครีมที่เจ้าของวันเกิดชอบ แล้วดูว่าผลงานในตู้โชว์จับคู่ทรงเค้ก ชั้นเค้ก และท็อปปิ้งแบบไหน ลองสลับดูระหว่างเค้กยอดนิยมกับผลงานล่าสุด กดหัวใจเก็บไว้ แล้วเริ่มแต่งเค้กเป่าเทียนของคุณเอง
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/cake" className="btn btn-primary">เริ่มแต่งเค้กวันเกิด 3D</Link>
            <Link href="/wishes/birthday" className="btn btn-ghost">ดูคำอวยพรวันเกิดพร้อมคัดลอก</Link>
          </div>
          <Byline path="/cake/showcase" />
          <h2 className="font-display text-2xl font-bold">ส่งเค้กหรือการ์ดวันเกิดดี?</h2>
          <p className="leading-7">เลือกเค้กถ้าจะเป่าเทียนพร้อมกันในวิดีโอคอล เลือกการ์ดถ้าเพื่อนแต่ละคนว่างคนละเวลา ทั้งสองแบบชวนเพื่อนช่วยกันทำได้</p>
          <Compare tools={["cake", "card"]} caption="เปรียบเทียบเค้กวันเกิด 3D กับการ์ดอวยพร 3D" />
          <Faq items={SHOWCASE_FAQ} />
          <Sources ids={["cake", "birthday", "chrome"]} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
