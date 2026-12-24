import type { Metadata } from "next";
import Header from "@/components/Header";
import Start from "@/components/windows/Start";
import { TEXT } from "@/lib/windows";

// A prototype to play with a few couples: not linked from the site and kept out of search until it is a real gift.
export const metadata: Metadata = {
  title: `${TEXT.name} เกมสองคนสำหรับคนอยู่ไกลกัน | presentmellow`,
  description: "เกมสามด่าน แขวนดาวบนฟ้าเดียวกัน เติมจดหมายจากรูปที่อีกคนถือ แล้วต่อสะพานเดินมาหากัน",
  robots: { index: false, follow: false },
};

const steps = [
  ["ส่งลิงก์ให้อีกคน", "แล้วโทรหากันไว้ ห้ามแอบดูจอกันนะ"],
  [`ด่าน 1 ${TEXT.stage1}`, "คนหนึ่งเห็นดาว อีกคนแขวนตามที่ได้ยิน จบรอบแล้วดูว่าต่อออกมาเป็นรูปอะไร"],
  [`ด่าน 2 ${TEXT.stage2}`, "คนหนึ่งถือจดหมายที่คำหาย อีกคนถือรูปวันนั้น ถามตอบกันจนเติมครบ"],
  [`ด่าน 3 ${TEXT.stage3}`, "กดพร้อมกันเพื่อต่อสะพาน เดินมาหากันหลบคลื่น แล้วเจอกันตรงกลาง"],
];

export default function Page() {
  return (
    <>
      <Header compact />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-md space-y-5 px-4 py-6">
        <div className="text-center">
          <TwoSides />
          <h1 className="font-display mt-3 text-3xl font-bold">{TEXT.name}</h1>
          <p className="mt-1 text-ink-soft">อยู่คนละที่ เห็นกันคนละครึ่ง ต้องคุยกันถึงจะครบ</p>
        </div>
        <div className="space-y-2">
          <Start />
          <p className="text-center text-sm text-ink-soft">เล่นสองเครื่อง ไม่ต้องล็อกอิน</p>
        </div>
        <ol className="sticker space-y-3 bg-white p-4">
          {steps.map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-butter font-bold" aria-hidden>{i + 1}</span>
              <span><b>{title}</b><br /><span className="text-sm text-ink-soft">{body}</span></span>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

/** Two windows on one sky, the stars in only one of them, the bridge between and the letter on it. */
function TwoSides() {
  const sky = (
    <>
      <rect width="88" height="96" rx="8" fill="var(--lilac)" />
      <circle cx="62" cy="24" r="11" fill="var(--butter)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M14 44a7 7 0 0 1 8-9 9 9 0 0 1 17 1 6 6 0 0 1 1 8z" fill="#fff" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
    </>
  );
  const frame = <><rect width="88" height="96" rx="8" fill="none" stroke="var(--ink)" strokeWidth="3" /><path d="M-4 96H92" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" /></>;
  const star = (x: number, y: number) => <path transform={`translate(${x} ${y})`} d="M0-6L1.8-1.8L6 0L1.8 1.8L0 6L-1.8 1.8L-6 0L-1.8-1.8Z" fill="var(--butter-deep)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />;
  return (
    <svg viewBox="0 0 200 128" className="mx-auto w-56" aria-hidden>
      <g transform="translate(6 4)">
        {sky}
        {star(20, 16)}{star(40, 24)}{star(74, 48)}
        <path d="M0 96V72H18V60H32V78H48V66H64V80H88V96z" fill="var(--pink-deep)" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
        {frame}
      </g>
      <g transform="translate(106 4)">
        {sky}
        <path d="M0 96V80L12 70L24 80V74H40V56L47 46L54 56V74L68 64L88 78V96z" fill="var(--mint-deep)" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
        {frame}
      </g>
      <path d="M36 101Q100 130 164 101M60 111v-8M140 111v-8" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(74 90) rotate(-6 26 17)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round">
        <rect width="52" height="34" rx="4" fill="#fff" />
        <path d="M1 3L26 20L51 3" fill="none" />
        <path d="M26 27c-9-5-7-13-2-11l2 2 2-2c5-2 7 6-2 11z" fill="var(--pink-deep)" />
      </g>
    </svg>
  );
}
