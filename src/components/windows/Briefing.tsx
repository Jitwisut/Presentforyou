"use client";
import { DUO, KINDS, LONG, ROUNDS, SHORT, SOLO, TEXT, type AnyRound, type Seat } from "@/lib/windows";

const SAME_SKY = "ฟ้า พระจันทร์ และเมฆเหมือนกันทั้งสองคน แต่เมืองข้างล่างไม่เหมือน";

export default function Briefing({ round, seat, onGo }: { round: AnyRound; seat: Seat; onGo: () => void }) {
  const stage = Math.ceil(round / ROUNDS), n = round - (stage - 1) * ROUNDS;
  const [title, ...body] = stage === 1 ? sky(round, seat) : stage === 2 ? post(round, seat) : bridge(round);
  return (
    <section className="pop-in sticker bg-white p-6 text-center">
      <p className="text-sm font-bold text-ink-soft">{/* the second round of the first two stages swaps the roles of the first */}
        {n === 2 && stage < 3 ? "สลับหน้าที่" : `รอบ ${n}`}</p>
      <h1 className="font-display mt-1 text-2xl font-bold">{title}</h1>
      {body.map((line) => <p key={line} className="mt-2 text-ink-soft">{line}</p>)}
      <button className="btn btn-primary mt-5 w-full py-3 text-lg" onClick={onGo}>{TEXT.start}</button>
    </section>
  );
}

/** The heading and the rules of a round of stage 1. The guest hangs first. */
function sky(round: number, seat: Seat) {
  const extra = KINDS.length - SOLO;
  if (round === 3) return [TEXT.together, `คุณเห็นดาว ${DUO} ดวงของอีกคน บอกเขาไป แล้วแขวนดาวของคุณอีก ${DUO} ดวงตามที่เขาบอก`, "ฟ้าเดียวกัน พูดไปแขวนไปได้เลย"];
  return (round === 1 ? seat === 1 : seat === 0)
    ? [TEXT.youHang, `ฟังอีกคนแล้วแขวนดาว ${SOLO} ดวง ในกล่องมีดาวเกินมา ${extra} ดวง`, `${SAME_SKY} ฟังตำแหน่งจากพระจันทร์กับเมฆ ไม่แน่ใจให้ถามกลับ`]
    : [TEXT.youTell, `บอกอีกคนให้แขวนดาว ${SOLO} ดวงตามที่คุณเห็น ในกล่องของเขามีดาวเกินมา ${extra} ดวง`, `${SAME_SKY} ให้บอกตำแหน่งจากพระจันทร์กับเมฆ`];
}

/** The same for stage 2. The opener writes first. */
function post(round: number, seat: Seat) {
  if (round === 6) return [TEXT.swap, `คุณมีจดหมายที่หายไป ${SHORT} คำ และรูปของจดหมายอีกคน ถามของตัวเอง แล้วตอบของเขา`, "ดูรูปให้ดีก่อนตอบ บางอย่างในรูปมีไว้หลอก"];
  return (round === 4 ? seat === 0 : seat === 1)
    ? [TEXT.youWrite, `จดหมายของคุณมีคำหายไป ${LONG} คำ ถามอีกคนแล้วเติมให้ครบ`, "เขาถือรูปวันนั้น แต่ไม่เห็นจดหมาย ถามให้ชัดว่าอยากรู้อะไร"]
    : [TEXT.youLook, "อีกคนมีจดหมายที่คำหายไป คุณไม่เห็นจดหมาย ฟังเขาถามแล้วตอบจากรูป", "ดูให้ดีก่อนตอบ บางอย่างในรูปมีไว้หลอก"];
}

/** Stage 3: both do the same, at the same moment. Round 9, the hug, has no briefing. */
function bridge(round: number) {
  if (round === 7) return [TEXT.planks, "จอคุณโชว์หน้าหมีที่อีกคนต้องกด ทำหน้าให้ดูหรือเล่าให้ฟัง แล้วฟังว่าของคุณต้องกดหน้าไหน", "นับ 1-2-3 แล้วกดพร้อมกัน ถูกหน้าและพร้อมกัน สะพานถึงจะตรง"];
  return [TEXT.walk, "กดค้างเพื่อเดินมาหากัน คุณเห็นแต่คลื่นที่จะซัดอีกคน เห็นแล้วรีบตะโกนบอกเขา", "อีกคนบอกให้หยุดเมื่อไร ปล่อยปุ่มทันที"];
}
