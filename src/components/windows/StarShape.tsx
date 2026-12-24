import { KINDS } from "@/lib/windows";

const INK = "#3B2F4A";

/** A five point star, one point straight up. */
function five(r: number, y: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 - 90) * Math.PI) / 180, d = i % 2 ? r * 0.48 : r;
    return `${i ? "L" : "M"}${(Math.cos(a) * d).toFixed(2)} ${(y + Math.sin(a) * d).toFixed(2)}`;
  }).join("") + "Z";
}

const RING = "M-7.2-2.2C-11.5-1.3-13.5.2-13 1.6-12 4.5-6 5.8.5 4.8 7.5 3.8 13.5.8 13-1.8 12.6-3.2 10.5-3.8 7.2-3.5";

/** Same order as KINDS. Each one fits a circle of radius 13 and has its own outline, so colour is never needed. */
const SHAPES = [
  <path key="five" d={five(13, 1)} fill="#FFDF6B" />,
  <path key="heart" d="M0 11C-8 5-12 0-12-4.5-12-8.5-9-11-5.8-11-3-11-1-9.5 0-7 1-9.5 3-11 5.8-11 9-11 12-8.5 12-4.5 12 0 8 5 0 11Z" fill="#FF9DB8" />,
  <path key="four" d="M0-13C1.6-5 5-1.6 13 0 5 1.6 1.6 5 0 13-1.6 5-5 1.6-13 0-5-1.6-1.6-5 0-13Z" fill="#AFD8FF" />,
  <g key="round">
    <circle r="9" fill="#FFFFFF" />
    <path d="M-5.5-1.5C-5-4-3-5.5-.5-5.8" fill="none" />
  </g>,
  <g key="flower" fill="#FFC2A1">
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-6.8" r="5.6" transform={`rotate(${a})`} />)}
    <circle r="4.2" fill="#FFF2C6" />
  </g>,
  <g key="comet">
    <path d="M-9.5 0 13-13 7-5 12.5-4 5 1.5 10 3.5 0 10Z" fill="#C9F0DC" />
    <circle cx="-4.5" cy="4.5" r="7" fill="#7FD8AE" />
  </g>,
  <g key="ring" transform="rotate(-22)">
    <circle r="7.5" fill="#CDBBFF" />
    <path d={RING} fill="none" stroke={INK} strokeWidth="4.6" />
    <path d={RING} fill="none" stroke="#FFE9A8" strokeWidth="2" />
  </g>,
  <path key="crescent" d="M4-12C-5-13-12-7-12 1-12 8-6 12.5 1 12.5 6 12.5 10 10 12 6.5 4 9-3.5 5-3.5-1.5-3.5-6-.5-10 4-12Z" fill="#FFB84D" />,
];

/** For use inside another svg: centred on [0, 0], `size` across. */
export function StarGlyph({ kind, size }: { kind: number; size: number }) {
  return <g transform={`scale(${size / 26})`} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">{SHAPES[kind]}</g>;
}

/** A star on its own. It is decoration unless `label` asks for it to be read out. */
export default function StarShape({ kind, className, label }: { kind: number; className?: string; label?: boolean }) {
  return (
    <svg viewBox="-15 -15 30 30" className={className} {...(label ? { role: "img", "aria-label": KINDS[kind] } : { "aria-hidden": true })}>
      <StarGlyph kind={kind} size={27} />
    </svg>
  );
}
