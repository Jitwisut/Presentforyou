"use client";
import { resultFor, TEXT, type RevealProps, type Seat, type Star } from "@/lib/windows";
import SkyWindow, { DrawStyle, Figure } from "./SkyWindow";

/** Never a scolding: the crooked picture is the fun part. */
function praise(score: number, total: number) {
  if (score === total) return "ตรงเป๊ะทุกดวง ใจตรงกันขนาดนี้เลย";
  if (score === total - 1) return "อีกนิดเดียวก็เป๊ะ ดวงนั้นแค่อยากเดินเล่น";
  if (score * 2 >= total) return "เบี้ยวกำลังน่ารัก ยังดูออกว่าฟ้าเดียวกัน";
  if (score > 0) return "ได้รูปทรงใหม่ของโลก เล่าให้ฟังหน่อยว่าเกิดอะไรขึ้น";
  return "ดาวย้ายบ้านกันหมดเลย รูปนี้มีแค่เราสองคนที่วาดได้";
}

export default function Reveal({ room, state, seat, round, onNext }: RevealProps) {
  const { puzzle, put, strays, score } = resultFor(room, state, round);
  // alone: the teller's window and the hanger's; together both did both, so the other's and then your own
  const hanger: Seat = round === 3 ? seat : puzzle.by[0];
  const hung = put.map((at, i): Star | null => (at ? { kind: puzzle.stars[i].kind, at } : null));
  const sides = [
    { label: TEXT.told, who: (1 - hanger) as Seat, stars: puzzle.stars as (Star | null)[], extra: [] as Star[], delay: 0.2 },
    { label: TEXT.hung, who: hanger, stars: hung, extra: strays, delay: 1.2 },
  ];
  return (
    <section className="flex flex-col gap-3 text-center">
      <DrawStyle />
      <header>
        <p className="text-sm text-ink-soft">ลากเส้นดูแล้ว…</p>
        <h1 className="pop-in font-display text-3xl font-bold" style={{ animationDelay: "1.8s" }}>ที่จริงมันคือ {puzzle.name}</h1>
      </header>
      <div className="-mx-2 grid grid-cols-2 gap-2.5">
        {sides.map(({ label, who, stars, extra, delay }) => (
          <figure key={label} className="min-w-0">
            <figcaption className="font-display text-lg font-bold">{label}</figcaption>
            <SkyWindow seat={who} city={state.cities[who]} moon={puzzle.moon} clouds={puzzle.clouds}>
              <Figure stars={stars} lines={puzzle.lines} size={13} draw delay={delay} />
              <Figure stars={extra} size={13} />
            </SkyWindow>
          </figure>
        ))}
      </div>
      <div className="sticker-sm bg-white p-3">
        <p className="font-display text-2xl font-bold">ตรงกัน {score} จาก {puzzle.stars.length} ดวง</p>
        <p className="text-sm">{praise(score, puzzle.stars.length)}</p>
      </div>
      <button type="button" className="btn btn-primary w-full" onClick={onNext}>{TEXT.next}</button>
    </section>
  );
}
