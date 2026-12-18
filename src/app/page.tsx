import { DOLL_PLANS } from "@/lib/dollPlans";
import { ASK_PLANS } from "@/lib/askPlans";
import GlobeIcon from "@/components/globe/Icon";
import { globePlan } from "@/lib/globe";
import Tree from "@/components/christmas/Tree";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import { BearDoodle, BoothDoodle, BouquetDoodle, CakeDoodle, LetterDoodle, LogoFull, Sparkle } from "@/components/Doodles";

const PRODUCTS = [
  { href: "/card", img: "card.svg", title: "การ์ดอวยพร 3D", desc: "การ์ดคริสต์มาส วันเกิด ปีใหม่ วาเลนไทน์ ตกแต่งปก เขียนเอง ใส่เพลง แล้วเปิดดูเป็นการ์ดพับ 3D · ฟรี", Doodle: LetterDoodle, bg: "bg-pink", ready: true },
  { href: "/snowglobe", img: "snowglobe.svg", title: "ลูกแก้วหิมะ 3D", desc: "ใส่รูปคู่ เขย่าให้หิมะฟุ้ง แล้วเปิดข้อความลับ · แต่งฟรี ส่ง 39 บาท", Doodle: GlobeIcon, bg: "bg-sky", ready: true },
  { href: "/christmas", title: "ต้นคริสต์มาสซ่อนคำอวยพร", desc: "แต่งต้นไม้แล้วซ่อนคำอวยพร 6 ชิ้น ให้คนรับเปิดไฟทั้งต้นด้วยตัวเอง", Doodle: Tree, bg: "bg-mint", ready: true },
  { href: "/bouquet", title: "ช่อดอกไม้ 3D", desc: "เลือกดอกไม้ 14 ชนิด ลากจัดเองทีละก้าน ใส่การ์ด รูป และเสียงพูด", Doodle: BouquetDoodle, bg: "bg-pink", ready: true },
  { href: "/cake", img: "cake.webp", title: "เค้กวันเกิด", desc: "แต่งเค้กหลายชั้น บีบครีม ปักเทียน ให้ผู้รับเป่าเทียนผ่านไมค์ได้จริง แล้วตัดดูไส้", Doodle: CakeDoodle, bg: "bg-butter", ready: true },
  { href: "/crochet", img: "crochet.webp", title: "ตุ๊กตาถัก", desc: "สัตว์ถัก 30 แบบ ตั้งชื่อ แต่งตัว เลือกท่า หรือจับคู่ให้เขา บีบแล้วพูดด้วยเสียงคุณ", Doodle: BearDoodle, bg: "bg-peach", ready: true },
  { href: "/photobooth", img: "photobooth.webp", title: "โฟโต้บูธ", desc: "เข้าตู้ 3D ถ่ายแถบรูป ใส่ฟิล์ม สติกเกอร์ ตรายาง ชวนเพื่อนที่อยู่คนละที่มาถ่ายลงแถบเดียวกัน", Doodle: BoothDoodle, bg: "bg-sky", ready: true },
  { href: "/ask", img: "ask.webp", title: "บอกรัก", desc: "เล่าเรื่องของเราเป็นหนังสือป๊อปอัพ 3D แล้วถามคำถามสำคัญ ปุ่ม \"ไม่\" กดยังไงก็ไม่โดน", Doodle: LetterDoodle, bg: "bg-lilac", ready: true },
];

const PERKS = [
  { t: "ผู้รับตอบกลับได้", d: "กดหัวใจหรือเขียนขอบคุณกลับมา และคุณจะรู้ทันทีที่เขาเปิดดู", c: "bg-pink" },
  { t: "ตั้งเวลาส่งได้", d: "ให้ของขวัญเปิดได้ตอนเที่ยงคืนวันเกิดพอดี ก่อนเวลาจะเห็นนับถอยหลัง", c: "bg-butter" },
  { t: "ชวนเพื่อนช่วยกันทำ", d: "ส่งลิงก์ให้แก๊ง แต่ละคนใส่ดอกไม้หนึ่งดอกพร้อมข้อความของตัวเอง", c: "bg-mint" },
  { t: "เซฟเป็นรูป/วิดีโอ", d: "บันทึกช่อดอกไม้เป็นรูปหรือคลิปหมุน 360° ลง IG Story ได้เลย", c: "bg-lilac" },
  { t: "ลิงก์ฟรีอยู่ได้ 24 ชั่วโมง", d: "ไม่ใช่แค่ชั่วโมงเดียว ผู้รับเปิดดูได้ทั้งวันแบบไม่ต้องรีบ", c: "bg-sky" },
  { t: "เปิดได้ใน LINE", d: "ไม่ต้องโหลดแอป ไม่ต้องสมัคร เปิดลิงก์หรือสแกน QR ก็เห็นเลย", c: "bg-peach" },
];

const FAQ = [
  ["ต้องสมัครสมาชิกไหม", "ไม่ต้อง ทั้งคนส่งและคนรับ ระบบจะจำของขวัญของคุณไว้ในเครื่องนี้ให้อัตโนมัติ ดูได้ที่หน้า \"ของขวัญของฉัน\""],
  ["ลิงก์เปิดได้นานแค่ไหน", "ลิงก์ฟรีเปิดได้ 24 ชั่วโมง นับจากเวลาที่ของขวัญเริ่มเปิดได้ (ถ้าตั้งเวลาส่ง จะนับจากเวลานั้น) หนังสือบอกรักมีตัวเลือก 7 วัน 15 วัน และ 30 วัน ส่วนตุ๊กตาถักมีตัวเลือก 7 และ 15 วัน"],
  ["ส่งไปแล้วแก้ได้ไหม", "แก้ได้ที่ลิงก์เดิมจนกว่าผู้รับจะเปิดดู"],
  ["ช่วยกันทำหลายคนยังไง", "ตอนจัดช่อ เปิดโหมด \"ชวนเพื่อนช่วยกัน\" แล้วส่งลิงก์ชวนให้เพื่อน แต่ละคนเลือกดอกไม้และเขียนข้อความของตัวเองได้ ผู้รับจะเห็นว่าดอกไหนมาจากใคร"],
  ["ตั้งเวลาส่งทำงานยังไง", "เลือกวันเวลาที่ต้องการ ถ้าผู้รับเปิดลิงก์ก่อนเวลา จะเห็นนับถอยหลังแทน ของขวัญจะเปิดได้เมื่อถึงเวลาตามนาฬิกาของเซิร์ฟเวอร์"],
];

export default function Home() {
  return (
    <>
      <Header container="max-w-6xl px-4 sm:px-8" />
      <main className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-8">
        {/* hero */}
        <section className="grid items-center gap-8 py-8 md:grid-cols-[1.2fr_1fr] md:py-14">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-semibold">
              <Sparkle className="h-4 w-4" /> ของขวัญออนไลน์ที่ทำเองกับมือ
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.25] sm:text-6xl md:text-5xl lg:text-6xl">
              ส่งความรู้สึก<br />
              <span className="relative inline-block">
                <span className="relative z-10">ผ่านจินตนาการ</span>
                <span className="absolute inset-x-0 bottom-1 -z-0 h-4 rounded-full bg-pink sm:h-5" />
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-ink-soft">
              ออกแบบของขวัญให้คนที่คุณรัก หรือคนที่คุณห่วงใย ด้วยดอกไม้ การ์ด และของขวัญที่คุณทำขึ้นเองจากความคิดและการออกแบบ
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/christmas" className="btn btn-ghost">แต่งต้นคริสต์มาส</Link>
              <Link href="/bouquet" className="btn btn-primary text-lg">เริ่มจัดช่อดอกไม้ — ฟรี</Link>
              <Link href="/bouquet?group=1" className="btn btn-ghost">ชวนเพื่อนช่วยกันทำ</Link>
            </div>
          </div>
          <div className="relative mx-auto w-64 sm:w-80">
            <BouquetDoodle className="wiggle relative w-full" />
          </div>
        </section>

        {/* products */}
        <section id="products" className="scroll-mt-20 py-6">
          <h2 className="font-display mb-5 text-2xl font-bold sm:text-3xl">เลือกของขวัญที่อยากทำ</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map(({ href, title, desc, Doodle, bg, ready, ...rest }, i) => {
              const img = "img" in rest ? rest.img : undefined;
              const inner = (
                <>
                  <div className="flex items-start justify-between">
                    <h3 className="font-display text-xl font-bold">{title}</h3>
                    {!ready && <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 text-xs font-bold">เร็ว ๆ นี้</span>}
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">{desc}</p>
                  {img ? (
                    <span className="relative mx-auto my-2 block size-40">
                      {/* soft ground shadow + lift on hover give the flat illustration some depth */}
                      <span aria-hidden className="absolute inset-x-6 bottom-0 h-4 rounded-full bg-ink/15 blur-md transition duration-300 group-hover:scale-75 group-hover:bg-ink/10" />
                      <Image src={`/products/${img}`} alt="" width={640} height={640} unoptimized draggable={false}
                        className="relative size-full object-contain drop-shadow-[0_8px_10px_rgba(59,47,74,0.28)] transition duration-300 ease-out group-hover:-translate-y-2 group-hover:rotate-[-3deg] group-hover:scale-105" />
                    </span>
                  ) : (
                    <Doodle className="mx-auto my-3 h-28 w-28" />
                  )}
                  {ready && <span className="btn btn-ghost mt-auto w-full">เริ่มทำ →</span>}
                </>
              );
              const cls = `group sticker ${bg} flex flex-col p-5 ${i === 0 ? "ring-2 ring-emerald-700" : ""} ${ready ? "transition hover:-translate-y-1" : "opacity-80"}`;
              return ready ? (
                <Link key={title} href={href} className={cls}>{inner}</Link>
              ) : (
                <div key={title} className={cls}>{inner}</div>
              );
            })}
          </div>
        </section>

        {/* perks */}
        <section className="py-12">
          <h2 className="font-display mb-2 text-2xl font-bold sm:text-3xl">มีอะไรพิเศษกว่า</h2>
          <p className="mb-6 text-ink-soft">ของขวัญไม่ควรจบแค่การส่ง มันควรเป็นบทสนทนา</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PERKS.map((p) => (
              <div key={p.t} className="sticker-sm flex gap-3 bg-white p-4">
                <span className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 border-ink ${p.c}`} />
                <div>
                  <h3 className="font-bold">{p.t}</h3>
                  <p className="text-sm text-ink-soft">{p.d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* how */}
        <section className="py-6">
          <h2 className="font-display mb-6 text-2xl font-bold sm:text-3xl">ทำยังไง</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {[
              ["จัดช่อ", "เลือกกระดาษห่อ ดอกไม้ และสี ลากแต่ละดอกไปวางตรงไหนก็ได้"],
              ["ใส่ความรู้สึก", "เขียนการ์ด แนบรูป อัดเสียง หรือชวนเพื่อนมาใส่ดอกไม้ด้วยกัน"],
              ["ส่ง", "ส่งลิงก์ หรือ QR ส่งทันทีหรือตั้งเวลาไว้ แล้วรอดูเขาตอบกลับ"],
            ].map(([t, d], i) => (
              <li key={t} className="sticker-sm bg-white p-5">
                <span className="font-display grid h-10 w-10 place-items-center rounded-full border-2 border-ink bg-butter text-lg font-bold">{i + 1}</span>
                <h3 className="mt-3 font-bold">{t}</h3>
                <p className="text-sm text-ink-soft">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* pricing */}
        <section id="pricing" className="scroll-mt-20 py-12">
          <h2 className="font-display mb-6 text-2xl font-bold sm:text-3xl">ราคา</h2>
          <p className="mb-4 text-sm">ต้นคริสต์มาสส่งฟรี · ลูกแก้วหิมะและแพ็กพิเศษคิดราคาต่อของขวัญ ผู้รับเปิดฟรี</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link href="/snowglobe" className="sticker bg-sky p-5"><h3 className="font-display text-xl font-bold">{globePlan.name} · {globePlan.price} ฿</h3><p className="mt-1 text-sm">{globePlan.duration} · ลองแต่งและใส่รูปได้ฟรี</p></Link>
            {Object.values(DOLL_PLANS).map(item => (
              <Link key={item.name} href="/crochet" className="sticker bg-white p-5">
                <h3 className="font-display text-xl font-bold">{item.name} · {item.price} ฿</h3>
                <p className="mt-1 text-sm">{item.duration} · เลือกได้จากสัตว์ทั้ง 30 แบบ</p>
              </Link>
            ))}
            {Object.values(ASK_PLANS).map(item => (
              <Link key={item.name} href="/ask" className={`sticker p-5 ${item.price ? "bg-white" : "bg-mint"}`}>
                <h3 className="font-display text-xl font-bold">{item.name} · {item.price ? item.price + " ฿" : "ฟรี"}</h3>
                <p className="mt-1 text-sm">{item.duration} · {item.details}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="scroll-mt-20 py-6">
          <h2 className="font-display mb-5 text-2xl font-bold sm:text-3xl">คำถามที่พบบ่อย</h2>
          <div className="space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="sticker-sm group bg-white px-5 py-4">
                <summary className="cursor-pointer list-none font-bold">
                  <span className="mr-2 inline-block transition group-open:rotate-45">+</span>
                  {q}
                </summary>
                <p className="mt-2 text-ink-soft">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t-2 border-dashed border-ink/30 flex flex-col items-center gap-2 py-6 text-center text-sm text-ink-soft">
        <LogoFull width={120} />
        presentmellow · ทำด้วยใจ ส่งด้วยลิงก์
      </footer>
    </>
  );
}
