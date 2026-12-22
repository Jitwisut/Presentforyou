import PackagePrice from "@/components/PackagePrice";
import { Faq, GuideLinks, Plans } from "@/components/seo/Content";
import { Graph } from "@/components/seo/Graph";
import { metadataFor } from "@/lib/seo/site";
import { PACKAGES, PACKAGE_IDS } from "@/lib/packages";
import GlobeIcon from "@/components/globe/Icon";
import JarIcon from "@/components/jar/Icon";
import GrowIcon from "@/components/grow/Icon";
import CountdownIcon from "@/components/countdown/Icon";
import Tree from "@/components/christmas/Tree";
import Link from "@/components/FeedbackLink";
import Image from "next/image";
import Header from "@/components/Header";
import ProductLink from "@/components/ProductLink";
import DropGrid from "@/components/DropGrid";
import StartButton from "@/components/StartButton";
import { BearDoodle, BoothDoodle, BouquetDoodle, CakeDoodle, LetterDoodle, LogoFull, Sparkle } from "@/components/Doodles";

export const metadata = metadataFor("/");

const PRODUCTS = [
  { href: "/countdown", title: "นับถอยหลังด้วยกัน", desc: "เปิดห้องเคาต์ดาวน์ปีใหม่ 2027 ชวนเพื่อนเขียนคำอวยพร แล้วดูทุกข้อความกลายเป็นพลุพร้อมกัน · เริ่มฟรี", Doodle: CountdownIcon, bg: "bg-butter", ready: true },
  { href: "/card", img: "card.svg", title: "การ์ดอวยพร 3D", desc: "การ์ดคริสต์มาส วันเกิด ปีใหม่ วาเลนไทน์ ตกแต่งปก เขียนเอง ใส่เพลง แล้วเปิดดูเป็นการ์ดพับ 3D · ฟรี", Doodle: LetterDoodle, bg: "bg-pink", ready: true },
  { href: "/grow", title: "ต้นไม้ที่โตทุกวัน", desc: `ปลูกต้นไม้ด้วยกันสองคน ต้องรดน้ำในวันเดียวกันถึงจะโต ครบ 7 วันออกดอกและเปิดข้อความ · ส่งด้วย Lover หรือ Forever`, Doodle: GrowIcon, bg: "bg-mint", ready: true },
  { href: "/jar", title: "ขวดโหล \"เปิดเมื่อ…\"", desc: "เขียนจดหมายใส่ขวดโหล เปิดเมื่อเหนื่อย เปิดเมื่อคิดถึง ตั้งเวลาปลดล็อกทีละใบได้ · แต่งฟรี ส่งฟรี", Doodle: JarIcon, bg: "bg-lilac", ready: true },
  { href: "/snowglobe", img: "snowglobe.svg", title: "ลูกแก้วหิมะ 3D", desc: `ใส่รูปคู่ เขย่าให้หิมะฟุ้ง แล้วเปิดข้อความลับ · ส่งด้วย Lover หรือ Forever`, Doodle: GlobeIcon, bg: "bg-sky", ready: true },
  { href: "/christmas", title: "ต้นคริสต์มาสซ่อนคำอวยพร", desc: "แต่งต้นไม้แล้วซ่อนคำอวยพร 6 ชิ้น ให้คนรับเปิดไฟทั้งต้นด้วยตัวเอง", Doodle: Tree, bg: "bg-mint", ready: true },
  { href: "/bouquet", title: "ช่อดอกไม้ 3D", desc: "เลือกดอกไม้และใบไม้รวม 14 ชนิด ลากจัดเองทีละก้าน ใส่การ์ด รูป และเสียงพูด", Doodle: BouquetDoodle, bg: "bg-pink", ready: true },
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
  { t: "เลือกอายุลิงก์ได้", d: "เริ่มต้นฟรี 1 ชั่วโมง หรือเลือกแพ็กเกจให้ผู้รับเปิดดูได้นานถึง 15 และ 30 วัน", c: "bg-sky" },
  { t: "เปิดได้ใน LINE", d: "ไม่ต้องโหลดแอป ไม่ต้องสมัคร เปิดลิงก์หรือสแกน QR ก็เห็นเลย", c: "bg-peach" },
];

const FAQ = [
  ["ส่งของขวัญออนไลน์ฟรีได้ไหม", `ได้ เช่น ช่อดอกไม้ เค้ก และการ์ดแบบ Starter เปิดดูได้ 1 ชั่วโมงนับจากเวลาเปิดที่ตั้งไว้ ส่วนลูกแก้วหิมะและต้นไม้ที่โตทุกวันส่งด้วยแพ็ก Lover หรือ Forever`],
  ["ส่งของขวัญให้แฟนที่อยู่ไกลโดยไม่รู้ที่อยู่ได้ไหม", "ได้ ของขวัญเป็นดิจิทัล ใช้แค่ช่องทางแชตที่ติดต่อกันได้ ถ้าอยู่คนละเขตเวลา ลองนัดเวลาเปิดกันก่อน แล้วส่งลิงก์ให้ล่วงหน้าทาง LINE"],
  ["ต้องสมัครสมาชิกไหม", "ไม่ต้องสมัครสมาชิก เลือกแพ็กเกจตอนส่งของขวัญแต่ละชิ้น ผู้รับเปิดดูฟรี"],
  ["ลิงก์เปิดได้นานแค่ไหน", "Starter เปิดได้ 1 ชั่วโมง Lover 15 วัน และ Forever 30 วัน เริ่มนับเมื่อถึงเวลาเปิดที่กำหนด"],
  ["ส่งไปแล้วแก้ไขได้ไหม", "แก้ไขจากหน้า “ของขวัญของฉัน” ในเบราว์เซอร์เดิมได้ก่อนผู้รับเปิด เมื่อเปิดแล้วจะเปลี่ยนข้อความในชิ้นนั้นไม่ได้"],
  ["ช่วยกันทำหลายคนยังไง", "ตอนจัดช่อ เปิดโหมด \"ชวนเพื่อนช่วยกัน\" แล้วส่งลิงก์ชวนให้เพื่อน แต่ละคนเลือกดอกไม้และเขียนข้อความของตัวเองได้ ผู้รับจะเห็นว่าดอกไหนมาจากใคร"],
  ["ตั้งเวลาส่งทำงานยังไง", "เลือกวันเวลาที่ต้องการ ถ้าผู้รับเปิดลิงก์ก่อนเวลา จะเห็นนับถอยหลังแทน ของขวัญจะเปิดได้เมื่อถึงเวลาตามนาฬิกาของเซิร์ฟเวอร์"],
] as const;

export default function Home() {
  return (
    <>
      <Graph path="/" faq={FAQ} />
      <Header />
      <main className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-8">
        {/* hero */}
        <section className="grid items-center gap-8 py-8 md:grid-cols-[1.2fr_1fr] md:py-14">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-semibold">
              <Sparkle className="h-4 w-4" /> presentmellow · ของขวัญที่ทำเองกับมือ
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.25] sm:text-6xl md:text-5xl lg:text-6xl">
              ส่งของขวัญออนไลน์<br />
              <span className="relative inline-block">
                <span className="relative z-10">ทำเองให้คนพิเศษ</span>
                <span className="absolute inset-x-0 bottom-1 -z-0 h-4 rounded-full bg-pink sm:h-5" />
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-ink-soft">
              จัดช่อดอกไม้ แต่งเค้กวันเกิด หรือทำการ์ด 3D ใส่รูปและคำอวยพร แล้วส่งลิงก์ผ่าน LINE หรือแชร์ QR ให้คนรับเปิดดูฟรีบนเว็บ
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <StartButton className="btn btn-primary text-lg">เริ่มทำของขวัญ</StartButton>
              <Link href="/bouquet" prefetch={false} className="btn btn-ghost">ส่งดอกไม้ออนไลน์</Link>
            </div>
          </div>
          <div className="relative mx-auto w-64 sm:w-80">
            <BouquetDoodle hero className="wiggle relative w-full" />
          </div>
        </section>

        {/* products */}
        <section id="products" className="scroll-mt-20 py-6">
          <h2 className="font-display mb-5 text-2xl font-bold sm:text-3xl">เลือกของขวัญที่อยากทำ</h2>
          <DropGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                      <Image src={`/products/${img}`} alt={title} width={640} height={640} unoptimized draggable={false}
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
                <ProductLink key={title} href={href} className={cls} style={{ "--i": i } as React.CSSProperties}>{inner}</ProductLink>
              ) : (
                <div key={title} className={cls} style={{ "--i": i } as React.CSSProperties}>{inner}</div>
              );
            })}
          </DropGrid>
        </section>

        <section className="sticker-sm bg-white p-5 sm:p-7">
          <h2 className="font-display text-2xl font-bold">ส่งอะไรให้คนพิเศษดี?</h2>
          <ul className="mt-4 space-y-3 leading-7">
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/birthday">ของขวัญวันเกิดออนไลน์</Link> ลองนัดวิดีโอคอลตอนเป่าเทียน ให้เพื่อนเปิดเค้กพร้อมกับที่คุณร้องเพลงให้ฟัง</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/long-distance">ของขวัญให้แฟนที่อยู่ไกล</Link> ถ้าเวลาไม่ตรงกัน อัดเสียงเล่าเรื่องวันนี้ใส่ช่อดอกไม้ให้เขาเปิดฟังหลังเลิกงาน</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/group-card">การ์ดอวยพรจากเพื่อนทั้งกลุ่ม</Link> ชวนแต่ละคนเขียนถึงความทรงจำคนละเรื่อง แล้วส่งการ์ดใบเดียวให้คนรับค่อย ๆ อ่าน</li>
          </ul>
        </section>

        {/* perks */}
        <section className="py-12">
          <h2 className="font-display mb-2 text-2xl font-bold sm:text-3xl">คนรับทำอะไรกับของขวัญได้บ้าง?</h2>
          <p className="mb-6 text-ink-soft">คนรับเปิดของขวัญผ่านเว็บแล้วเล่นกับสิ่งที่คุณทำไว้ได้ เช่น หมุนช่อดอกไม้ เป่าเทียนบนเค้ก หรือบีบตุ๊กตาฟังเสียงคุณ จากนั้นส่งหัวใจหรือเขียนข้อความตอบกลับให้คุณอ่านได้</p>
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
          <h2 className="font-display mb-6 text-2xl font-bold sm:text-3xl">ส่งของขวัญออนไลน์อย่างไร?</h2>
          <p className="mb-5 text-ink-soft">เลือกของขวัญแล้วตกแต่งในเว็บ เมื่อพร้อมให้เลือกแพ็กเกจและเวลาเปิด จากนั้นส่งลิงก์ให้คนรับด้วยตัวเอง ถ้าเปิดลิงก์ก่อนเวลาที่ตั้งไว้ คนรับจะเห็นหน้าจอนับถอยหลัง</p>
          <ol className="grid gap-4 sm:grid-cols-3">
            {[
              ["เลือกของขวัญ", "เลือกเค้กสำหรับวันเกิด หรือการ์ดกลุ่มถ้าอยากให้เพื่อนร่วมเขียน"],
              ["ใส่ความรู้สึก", "ใส่ชื่อเล่น รูป หรือคำอวยพร แล้วตรวจตัวอย่างก่อนส่ง"],
              ["ส่งให้ผู้รับ", "คัดลอกลิงก์สำหรับผู้รับไปส่งในแชต หรือให้ผู้รับสแกน QR"],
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
          <h2 className="font-display mb-6 text-2xl font-bold sm:text-3xl">ส่งของขวัญออนไลน์ราคาเท่าไร?</h2>
          <p className="mb-4 text-sm">แต่งของขวัญได้ฟรี เลือกแพ็กเกจเมื่อพร้อมส่ง ผู้รับเปิดดูฟรี ถ้าต้องการส่ง<Link className="inline-flex min-h-11 items-center underline" href="/snowglobe">ลูกแก้วหิมะ</Link>หรือ<Link className="inline-flex min-h-11 items-center underline" href="/grow">ต้นไม้ที่โตทุกวัน</Link> ให้เลือก Lover หรือ Forever</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {PACKAGE_IDS.map((id) => {
              const item = PACKAGES[id];
              return (
                <div key={id} className={`sticker flex flex-col p-5 ${item.bg}`}>
                  <h3 className="font-display text-xl font-bold">{item.name} · <PackagePrice price={item.price} /></h3>
                  <p className="mt-1 text-sm font-bold">ลิงก์เปิดได้ {item.duration}</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {item.perks.map((t) => <li key={t}>• {t}</li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <details className="mb-6">
          <summary className="mb-3 cursor-pointer font-bold underline">ตารางเปรียบเทียบแพ็กเกจทั้ง 3 แบบ</summary>
          <Plans />
        </details>
        <Faq items={FAQ} />
      </main>
      <footer className="border-t-2 border-dashed border-ink/30 flex flex-col items-center gap-2 py-6 text-center text-sm text-ink-soft">
        <GuideLinks />
        <LogoFull width={120} />
        presentmellow · ทำด้วยใจ ส่งด้วยลิงก์
      </footer>
    </>
  );
}
