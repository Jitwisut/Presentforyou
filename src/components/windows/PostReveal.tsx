"use client";
import { useState } from "react";
import { postResults, TEXT, type PostResult, type PostRevealProps } from "@/lib/windows";
import { Paper, Polaroid } from "./Photo";

/** Never a scolding: the made-up day is the fun part. */
function praise(score: number, total: number) {
  if (score === total) return "จำได้ตรงกันหมดเลย เหมือนไปด้วยกันมาจริง ๆ";
  if (score === total - 1) return "เกือบครบแล้ว ที่เหลือถือว่าแต่งเติมให้สนุก";
  if (score * 2 >= total) return "จริงครึ่งแต่งครึ่ง เล่าต่อได้อีกยาว";
  if (score > 0) return "วันนั้นฉบับใหม่ สนุกกว่าเดิมอีก";
  return "คนละวันกันเลย งั้นนัดไปทำวันนี้ด้วยกันไหม";
}

export default function PostReveal({ room, state, seat, round, onNext }: PostRevealProps) {
  // the letter you wrote comes first
  const results = postResults(room, state, round).sort((a) => (a.by === seat ? -1 : 1));
  return (
    <section className="flex flex-col gap-4 text-center">
      <header>
        <h1 className="font-display text-2xl font-bold">จดหมายมาถึงแล้ว</h1>
        <p className="text-sm text-ink-soft">เทียบกันดูสิ แตะรูปเพื่อดูใหญ่ ๆ</p>
      </header>
      {results.map((r) => <Letter key={r.by} result={r} title={results.length > 1 ? (r.by === seat ? "จดหมายที่คุณเขียน" : "จดหมายที่อีกคนเขียน") : ""} />)}
      <button type="button" className="btn btn-primary w-full" onClick={onNext}>{TEXT.next}</button>
    </section>
  );
}

function Letter({ result: r, title }: { result: PostResult; title: string }) {
  const [big, setBig] = useState<number | null>(null);
  return (
    <article className="flex flex-col gap-3">
      {title && <h2 className="font-display text-lg font-bold">{title}</h2>}
      <div className="-mx-2 grid grid-cols-2 items-start gap-2">
        {([[TEXT.really, r.photo], [TEXT.told2, r.told]] as const).map(([caption, photo], i) => (
          <button key={caption} type="button" aria-expanded={big === i} onClick={() => setBig(big === i ? null : i)} className={`block min-w-0 ${big === i ? "order-first col-span-2" : ""}`}>
            <Polaroid photo={photo} caption={caption} />
          </button>
        ))}
      </div>
      <Paper className="px-3 py-2">
        <p className="min-h-8 pr-11 font-display font-bold leading-6">{r.hello}</p>
        {r.lines.map((l, i) => (
          <p key={i} className="py-1 text-[15px] leading-6">
            {l.before}
            {/* the truth sits right under the word it corrects */}
            <span className="mx-0.5 inline-block text-center align-top">
              <mark className={`rounded-md border-b-2 border-ink px-1.5 font-bold text-ink ${l.right ? "bg-mint" : "bg-pink"}`}>{l.got}</mark>
              {!l.right && <span className="mt-1 block text-xs leading-4 text-ink-soft">ในรูปคือ {l.asked}</span>}
            </span>
            {l.after}
          </p>
        ))}
        <p className="text-right text-sm text-ink-soft">{r.bye}</p>
      </Paper>
      <div className="sticker-sm bg-white p-3">
        <p className="font-display text-xl font-bold">ตรงกับรูป {r.score} จาก {r.lines.length} คำ</p>
        <p className="text-sm">{praise(r.score, r.lines.length)}</p>
      </div>
    </article>
  );
}
