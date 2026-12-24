"use client";
import { PLANKS, planksOf, TEXT, type BridgeRevealProps, type Plank, type Seat } from "@/lib/windows";
import BridgeScene from "./BridgeScene";
import Face from "./Face";

function praise(straight: number) {
  if (straight === PLANKS) return "เรียบกริบทุกแผ่น ใจตรงกันจนน่าหมั่นไส้";
  if (straight >= PLANKS - 1) return "เกือบเรียบหมด มีแผ่นเดียวไว้ให้สะดุดเล่น";
  if (straight * 2 >= PLANKS) return "เดินได้สบาย กระโดดข้ามนิดหน่อยพอ";
  if (straight > 0) return "สะพานผจญภัย จับมือกันไว้แน่น ๆ";
  return "เบี้ยวครบทุกแผ่น เป็นสะพานที่ไม่มีใครเหมือน";
}

/** What one seat was to press, and what it did. */
function Pressed({ plank, seat }: { plank: Plank; seat: Seat }) {
  return (
    <span className="flex items-center justify-center gap-0.5">
      <Face face={plank.asked[seat]} seat={seat} className="size-10" />
      {plank.right[seat] ? <span role="img" aria-label="กดตรง" className="w-13 font-bold">✓</span> : (
        <><span role="img" aria-label="แต่กด" className="text-xs">→</span><Face face={plank.got[seat]} seat={seat} className="size-10 rounded-full bg-pink" /></>
      )}
    </span>
  );
}

export default function BridgeReveal({ room, state, seat, onNext }: BridgeRevealProps) {
  const laid = planksOf(room, state), straight = laid.filter((p) => p.straight).length, other = (1 - seat) as Seat;
  return (
    <section className="flex flex-col gap-3 text-center">
      <header>
        <h1 className="font-display text-3xl font-bold">{TEXT.laid}</h1>
        <p className="text-sm text-ink-soft">ตรง {straight} จาก {PLANKS} แผ่น · {praise(straight)}</p>
      </header>
      <div className="overflow-hidden rounded-2xl border-2 border-ink">
        <BridgeScene planks={laid} label={`สะพานเสร็จแล้ว ตรง ${straight} จาก ${PLANKS} คู่`} />
      </div>
      <table className="sticker-sm w-full border-separate border-spacing-y-1 bg-white px-1 text-sm">
        <thead><tr><th className="w-24">แผ่น</th><th>หน้าของคุณ</th><th>หน้าของอีกคน</th></tr></thead>
        <tbody>
          {laid.map((p, i) => (
            <tr key={i}>
              <th scope="row" className={`rounded-lg px-1 py-0.5 text-left leading-4 ${p.straight ? "bg-mint" : "bg-peach"}`}>
                {i + 1} · {p.straight ? "ตรง" : "เบี้ยว"}
                <span className="block text-[11px] font-normal">ห่าง {(p.gap / 1000).toFixed(1)} วิ</span>
              </th>
              <td><Pressed plank={p} seat={seat} /></td>
              <td><Pressed plank={p} seat={other} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="btn btn-primary w-full" onClick={onNext}>{TEXT.next}</button>
    </section>
  );
}
