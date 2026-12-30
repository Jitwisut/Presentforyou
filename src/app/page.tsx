import PackagePrice from "@/components/PackagePrice";
import { Byline, Faq, SiteFooter, Sources, Plans, Summary } from "@/components/seo/Content";
import { LatestReviews } from "@/components/reviews/ReviewList";
import { Graph } from "@/components/seo/Graph";
import { metadataFor } from "@/lib/seo/site";
import { tools, type Path } from "@/lib/seo/catalog";
import { PACKAGES, PACKAGE_IDS } from "@/lib/packages";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import GiftGallery from "@/components/gallery/GiftGallery";
import StartButton from "@/components/StartButton";
import HeroReel from "@/components/gallery/HeroReel";
import { Covers, HeroCover } from "@/components/gallery/Covers";
import reel from "@/components/gallery/heroReel.module.css";
import { Sparkle } from "@/components/Doodles";

export const metadata = metadataFor("/");
export const revalidate = 600;

const PERKS = [
  { t: "ผู้รับตอบกลับได้", d: "กดหัวใจหรือเขียนขอบคุณกลับมา และคุณจะรู้ทันทีที่เขาเปิดดู", c: "bg-pink" },
  { t: "ตั้งเวลาส่งได้", d: "ให้ของขวัญเปิดได้ตอนเที่ยงคืนวันเกิดพอดี ก่อนเวลาจะเห็นนับถอยหลัง", c: "bg-butter" },
  { t: "ชวนเพื่อนช่วยกันทำ", d: "ส่งลิงก์ให้แก๊ง แต่ละคนใส่ดอกไม้หนึ่งดอกพร้อมข้อความของตัวเอง", c: "bg-mint" },
  { t: "เซฟเป็นรูป/วิดีโอ", d: "บันทึกช่อดอกไม้เป็นรูปหรือคลิปหมุน 360° ลง IG Story ได้เลย", c: "bg-lilac" },
  { t: "เลือกอายุลิงก์ได้", d: "เริ่มต้นฟรี 1 ชั่วโมง หรือเลือกแพ็กเกจให้ผู้รับเปิดดูได้นานถึง 15 วันและ 1 ปี", c: "bg-sky" },
  { t: "เปิดได้ใน LINE", d: "ไม่ต้องโหลดแอป ไม่ต้องสมัคร เปิดลิงก์หรือสแกน QR ก็เห็นเลย", c: "bg-peach" },
];

const HOW_STEPS = [
  ["เลือกของขวัญ", "เลือกเค้กสำหรับวันเกิด ช่อดอกไม้ การ์ดกลุ่ม หรือหนังสือบอกรักจาก 11 แบบ"],
  ["ใส่ความรู้สึก", "ใส่ชื่อเล่น รูป เสียงพูด หรือคำอวยพร แล้วตรวจตัวอย่างก่อนส่ง"],
  ["ส่งให้ผู้รับ", "คัดลอกลิงก์สำหรับผู้รับไปส่งในแชต LINE หรือให้ผู้รับสแกน QR"],
] as const;

const FAQ = [
  ["ส่งของขวัญออนไลน์ฟรีได้ไหม?", `ได้ เช่น ช่อดอกไม้ เค้ก การ์ด หนังสือบอกรัก โฟโต้บูธ ตุ๊กตาถัก ขวดโหล ต้นคริสต์มาส และห้องนับถอยหลัง ใช้แพ็ก Starter ส่งฟรี เปิดดูได้ 1 ชั่วโมงนับจากเวลาเปิดที่ตั้งไว้ ส่วนลูกแก้วหิมะและต้นไม้ที่โตทุกวันส่งด้วยแพ็ก Lover ขึ้นไป`],
  ["ส่งของขวัญให้แฟนที่อยู่ไกลโดยไม่รู้ที่อยู่ได้ไหม?", "ได้ ของขวัญเป็นดิจิทัล 3D ใช้แค่ช่องทางแชตที่ติดต่อกันได้ ถ้าอยู่คนละเขตเวลา ลองนัดเวลาเปิดกันก่อน แล้วส่งลิงก์ให้ล่วงหน้าทาง LINE"],
  ["เปิดของขวัญใน LINE หรือบนมือถือต้องโหลดแอปไหม?", "ไม่ต้องโหลดแอปและไม่ต้องสมัครสมาชิก ผู้รับแตะลิงก์ในแชต LINE หรือสแกน QR ก็สามารถหมุนดูของขวัญ 3D เป่าเทียนผ่านไมค์ หรือฟังเสียงบนเว็บเบราว์เซอร์ได้ทันที"],
  ["presentmellow ต่างจากการส่งของขวัญออนไลน์ทั่วไปอย่างไร?", "presentmellow เป็นของขวัญดิจิทัล 3D ที่ผู้สร้างออกแบบเองได้ทุกชิ้นและผู้รับโต้ตอบบนหน้าจอได้จริง เช่น เป่าเทียนผ่านไมค์ บีบตุ๊กตาฟังเสียง หรือรดน้ำต้นไม้ด้วยกัน โดยไม่มีการจัดส่งสินค้าทางไปรษณีย์"],
  ["ต้องสมัครสมาชิกไหม?", "ไม่ต้องสมัครสมาชิก เลือกแพ็กเกจตอนส่งของขวัญแต่ละชิ้น จ่ายหนึ่งครั้งส่งได้หนึ่งชิ้น ผู้รับเปิดดูฟรี"],
  ["ลิงก์เปิดได้นานแค่ไหน?", "Starter เปิดได้ 1 ชั่วโมง Lover 15 วัน Darling 30 วัน และ Forever 1 ปี เริ่มนับเมื่อถึงเวลาเปิดที่กำหนด ส่งแล้วก็ยังอัปเกรดเพื่อเก็บลิงก์เดิมต่อได้ จนถึง 7 วันหลังลิงก์หมดอายุ"],
  ["ส่งไปแล้วแก้ไขได้ไหม?", "แก้ไขจากหน้า “ของขวัญของฉัน” ในเบราว์เซอร์เดิมได้ก่อนผู้รับเปิด เมื่อเปิดแล้วจะเปลี่ยนข้อความในชิ้นนั้นไม่ได้"],
  ["ช่วยกันทำหลายคนยังไง?", "ตอนจัดช่อ ทำการ์ด ปักเทียนเค้ก หรือถ่ายโฟโต้บูธ เปิดโหมดชวนเพื่อนแล้วส่งลิงก์ชวนให้เพื่อนแต่ละคนเข้ามาร่วมสร้าง จากนั้นส่งลิงก์สำหรับผู้รับแยกต่างหาก ส่วนห้องนับถอยหลังให้เปิดห้องก่อน แล้วส่งลิงก์ชวนให้เพื่อนเขียนคำอวยพรได้จนถึงเวลา"],
  ["ตั้งเวลาส่งทำงานยังไง?", "เลือกวันเวลาที่ต้องการ ถ้าผู้รับเปิดลิงก์ก่อนเวลา จะเห็นนับถอยหลังแทน ของขวัญจะเปิดได้เมื่อถึงเวลาตามนาฬิกาของเซิร์ฟเวอร์"],
] as const;

const TOOL_PATHS = tools.map(t => `/${t}` as Path);

export default function Home() {
  return (
    <>
      <Graph
        path="/"
        faq={FAQ}
        steps={HOW_STEPS.map(([t, d]) => `${t}: ${d}`)}
        stepsName="วิธีส่งของขวัญออนไลน์ 3D ผ่าน LINE บน presentmellow"
        list={TOOL_PATHS}
        listName="ของขวัญออนไลน์ทั้ง 11 แบบบน presentmellow"
      />
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-8">
        <Covers>
          {/* hero */}
          <HeroReel>
            <div className={reel.intro}>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-semibold">
                <Sparkle className="h-4 w-4" /> presentmellow · ของขวัญ 3D ที่ทำเองกับมือ
              </p>
              <h1 className="font-display text-[clamp(1.75rem,9vw,2.25rem)] font-bold leading-[1.35] text-wrap sm:text-6xl md:text-5xl lg:text-6xl">
                ส่งของขวัญออนไลน์<br />
                <span className="relative inline-block">
                  <span className="relative z-10">ทำเองให้คนพิเศษ</span>
                  <span className="absolute inset-x-0 bottom-1 -z-0 h-4 rounded-full bg-pink sm:h-5" />
                </span>
              </h1>
              <p data-speakable className="mt-5 max-w-md text-lg text-ink-soft">
                จัดช่อดอกไม้ 3D แต่งเค้กวันเกิดเป่าเทียน ทำการ์ด หรือทำเว็บบอกรัก ใส่รูปและเสียงพูด แล้วส่งลิงก์ผ่าน LINE หรือแชร์ QR ให้คนรับเปิดดูฟรีบนเว็บ
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <StartButton className="btn btn-primary text-lg">เริ่มทำของขวัญ</StartButton>
                <Link href="/bouquet" prefetch={false} className="btn btn-ghost">ส่งดอกไม้ออนไลน์</Link>
              </div>
            </div>
            <div className={reel.message}>
              <Sparkle />
              <p className="font-display font-bold">ทุกความรู้สึก<br />ส่งถึงกันได้</p>
              <Sparkle />
            </div>
            {([
              { href: "/bouquet", title: "ช่อดอกไม้", image: "bouquet", style: reel.flowers },
              { href: "/cake", title: "เค้กวันเกิด", image: "cake", style: reel.cake },
              { href: "/crochet", title: "ตุ๊กตาถัก", image: "doll", style: reel.bear },
            ] as const).map(({ href, title, image, style }) => (
              <Link key={href} href={href} data-preview={image === "doll" ? "crochet" : image} prefetch={false} className={`${reel.tile} ${style}`}>
                <HeroCover part={image} />
                <span className="font-display font-bold">{title}</span>
                <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 16 16 4M5 4h11v11" />
                </svg>
              </Link>
            ))}
            <div className={reel.all}>
              <StartButton className="btn btn-primary">ดูของขวัญทั้งหมด ↓</StartButton>
            </div>
          </HeroReel>

          {/* products */}
          <GiftGallery />
        </Covers>

        <section className="sticker-sm bg-white p-5 sm:p-7">
          <h2 className="font-display text-2xl font-bold">ส่งอะไรให้คนพิเศษดี? เลือกตามโอกาส</h2>
          <ul className="mt-4 grid gap-3 leading-7 sm:grid-cols-2">
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/valentine">ของขวัญวาเลนไทน์ออนไลน์</Link> จัดช่อดอกไม้ 3D แนบเสียงพูด พร้อมไอเดียให้ผู้ชาย ผู้หญิง และคนคุย</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/birthday">ของขวัญวันเกิดออนไลน์</Link> เป่าเทียนเค้ก 3D ผ่านไมค์พร้อมกันในวิดีโอคอล หรือทำการ์ดวันเกิด</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/anniversary">ของขวัญวันครบรอบให้แฟน</Link> เล่าเรื่องของเราเป็นหนังสือ 3D จากรูปคู่ หรือทำแถบรูปโฟโต้บูธ</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/confession">เว็บขอเป็นแฟนและบอกรัก</Link> เล่าความทรงจำในหนังสือป๊อปอัพ 3D จบด้วยคำถาม และลองเล่นตัวอย่างได้ก่อนทำ</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/apology">เว็บง้อแฟนออนไลน์</Link> ส่งคำขอโทษผ่านหนังสือ 3D หรือขวดโหลเปิดเมื่อหายโกรธ</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/long-distance">ของขวัญให้แฟนที่อยู่ไกล</Link> อัดเสียงใส่ตุ๊กตาถัก ช่อดอกไม้ หรือปลูกต้นไม้รดน้ำด้วยกัน 7 วัน</li>
            <li><Link prefetch={false} className="font-bold underline" href="/gifts/group-card">การ์ดอวยพรจากเพื่อนทั้งกลุ่ม</Link> ชวนเพื่อนทั้งห้องหรือทีมงานร่วมเซ็นการ์ดรับปริญญา อำลา หรือขอบคุณครู</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link prefetch={false} href="/gifts" className="btn btn-ghost text-sm">ดูไอเดียครบทั้ง 10 โอกาส</Link>
            <Link prefetch={false} href="/gifts/no-address" className="btn btn-ghost text-sm">ส่งของขวัญไม่รู้ที่อยู่</Link>
            <Link prefetch={false} href="/wishes/teacher" className="btn btn-ghost text-sm">คำอวยพรวันครู</Link>
            <Link prefetch={false} href="/wishes/anniversary" className="btn btn-ghost text-sm">คำอวยพรวันครบรอบแฟน</Link>
            <Link prefetch={false} href="/wishes/valentine" className="btn btn-ghost text-sm">ข้อความวาเลนไทน์และบอกรัก</Link>
            <Link prefetch={false} href="/wishes/birthday" className="btn btn-ghost text-sm">คำอวยพรวันเกิด</Link>
            <Link prefetch={false} href="/wishes" className="btn btn-ghost text-sm">รวมคำอวยพรพร้อมคัดลอก</Link>
          </div>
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
            {HOW_STEPS.map(([t, d], i) => (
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
          <p className="mb-4 text-sm">แต่งของขวัญได้ฟรี เลือกแพ็กเกจเมื่อพร้อมส่ง จ่ายหนึ่งครั้งส่งได้หนึ่งชิ้น ผู้รับเปิดดูฟรี ถ้าต้องการส่ง<Link className="underline" href="/snowglobe">ลูกแก้วหิมะ</Link>หรือ<Link className="underline" href="/grow">ต้นไม้ที่โตทุกวัน</Link> ให้เลือก Lover ขึ้นไป</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PACKAGE_IDS.map((id) => {
              const item = PACKAGES[id];
              return (
                <div key={id} className={`sticker flex flex-col p-5 ${item.bg}`}>
                  <h3 className="font-display text-xl font-bold">{item.name} · <PackagePrice regular price={item.price} /></h3>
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
          <summary className="mb-3 cursor-pointer font-bold underline">ตารางเปรียบเทียบแพ็กเกจทั้ง 4 แบบ</summary>
          <Plans />
        </details>
        <Summary title="presentmellow คืออะไร? สรุปสั้น ๆ (TL;DR)" rows={[
          ["คืออะไร", "เว็บทำของขวัญออนไลน์ 3D ด้วยตัวเอง แล้วส่งเป็นลิงก์หรือ QR ผ่าน LINE"],
          ["เหมาะกับใคร", "คนที่อยากส่งความรู้สึกให้แฟน เพื่อน หรือครอบครัวที่อยู่ไกล โดยไม่ต้องรู้ที่อยู่"],
          ["ส่งฟรีได้ไหม", "ได้ 9 จาก 11 แบบด้วย Starter ลิงก์เปิดได้ 1 ชั่วโมง"],
          ["ข้อจำกัด", "เป็นของขวัญบนหน้าจอ ไม่มีการส่งดอกไม้หรือเค้กจริง"],
        ]} />
        <LatestReviews />

        <Faq items={FAQ} />
        <Sources ids={["line", "chrome", "qr"]} />
        <div className="mt-6"><Byline path="/" /></div>
      </main>
      <SiteFooter path="/" />
    </>
  );
}
