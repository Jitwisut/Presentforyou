import type { BoxId } from "@/lib/forever";
import css from "./box.module.css";

const INK = "#3B2F4A";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;
/** How long the opening plays before the gift takes over. */
export const OPENING_MS = 1500;

/** The initials, shrunk so that six Thai letters still fit. */
function Initials({ text, x, y, room, fill }: { text: string; x: number; y: number; room: number; fill: string }) {
  if (!text) return null;
  const letters = Math.max(1, Array.from(text).filter((c) => !/\p{M}/u.test(c)).length);
  const size = Math.min(26, (room / letters) * 1.45);
  return <text x={x} y={y + size * 0.34} textAnchor="middle" fontSize={size} fontWeight="700" fill={fill} className="font-display">{text}</text>;
}

const Heart = ({ x, y, r, fill, ...p }: { x: number; y: number; r: number; fill: string } & React.SVGProps<SVGPathElement>) => (
  <path d={`M${x} ${y + r * 0.95}C${x - r * 1.7} ${y - r * 0.15} ${x - r * 0.75} ${y - r * 1.25} ${x} ${y - r * 0.45}C${x + r * 0.75} ${y - r * 1.25} ${x + r * 1.7} ${y - r * 0.15} ${x} ${y + r * 0.95}Z`} fill={fill} {...S} {...p} />
);
const starPath = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.46 : r;
    return `${i ? "L" : "M"}${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
  }).join("") + "Z";
const Petal = ({ x, y, turn, fill }: { x: number; y: number; turn: number; fill: string }) => (
  <path d="M0-9C8-7 8 5 0 9C-8 5-8-7 0-9Z" fill={fill} {...S} strokeWidth={2} transform={`translate(${x} ${y}) rotate(${turn})`} />
);

/** Things that fly out of the middle once it opens. */
const BURST = Array.from({ length: 14 }, (_, i) => {
  const a = -Math.PI / 2 + (i - 6.5) * 0.21, d = 62 + (i % 3) * 22;
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, turn: (i * 77) % 360, wait: (i % 5) * 45 };
});
function Burst({ y, kind }: { y: number; kind: BoxId }) {
  return (
    <g transform={`translate(110 ${y})`}>
      {BURST.map((b, i) => (
        <g key={i} className={css.bit} style={{ "--x": `${b.dx}px`, "--y": `${b.dy}px`, "--r": `${b.turn}deg`, "--w": `${b.wait}ms` } as React.CSSProperties}>
          {kind === "ribbon" ? <Petal x={0} y={0} turn={b.turn} fill={i % 2 ? "#F48FB1" : "#E2557F"} />
            : kind === "balloon" ? <Heart x={0} y={0} r={7} fill={i % 2 ? "#FF8FAB" : "#FFC93C"} strokeWidth={2} />
              : <path d={starPath(0, 0, i % 3 ? 7 : 11)} fill={i % 2 ? "#FFC93C" : "#FFF2C6"} {...S} strokeWidth={2} />}
        </g>
      ))}
    </g>
  );
}

function Ribbon({ seal }: { seal: string }) {
  return (
    <>
      <ellipse cx="110" cy="194" rx="72" ry="8" fill={INK} opacity=".13" />
      <rect x="46" y="100" width="128" height="92" rx="9" fill="#FFD9E2" {...S} />
      <path d="M46 176h128v7a9 9 0 0 1-9 9H55a9 9 0 0 1-9-9Z" fill="#F7B6C8" />
      <rect x="46" y="100" width="128" height="92" rx="9" fill="none" {...S} />
      <rect x="97" y="100" width="26" height="92" fill="#E2557F" {...S} />
      <Burst y={104} kind="ribbon" />
      <g className={css.lid}>
        <rect x="36" y="72" width="148" height="32" rx="8" fill="#FFE9EF" {...S} />
        <rect x="97" y="72" width="26" height="32" fill="#E2557F" {...S} />
        <path d="M110 70C88 34 52 36 56 58c3 16 34 18 54 12Z" fill="#E2557F" {...S} />
        <path d="M110 70c22-36 58-34 54-12-3 16-34 18-54 12Z" fill="#E2557F" {...S} />
        <path d="M108 68C94 48 74 46 70 56M112 68c14-20 34-22 38-12" fill="none" stroke="#B93660" strokeWidth="3" strokeLinecap="round" />
        <circle cx="110" cy="62" r="20" fill="#F48FB1" {...S} />
        <path d="M110 48c10 0 15 8 13 16-2 7-12 10-18 5-5-4-3-12 4-12 5 0 6 6 2 8" fill="none" {...S} strokeWidth={2.6} />
        <path d="M92 74c-10 0-15 6-15 11 8 1 15-3 17-9ZM128 74c10 0 15 6 15 11-8 1-15-3-17-9Z" fill="#7FC8A9" {...S} />
      </g>
      {seal && (
        <g className={css.tag}>
          <path d="M128 108l12 14" fill="none" {...S} strokeWidth={2} />
          <path d="M132 124l12-8h34a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6h-34l-12-8Z" fill="#FFF9F4" {...S} />
          <circle cx="140" cy="133" r="2.6" fill={INK} />
          <Initials text={seal} x={163} y={133} room={34} fill="#B93660" />
        </g>
      )}
    </>
  );
}

function Chest({ seal }: { seal: string }) {
  return (
    <>
      <ellipse cx="110" cy="194" rx="78" ry="8" fill={INK} opacity=".13" />
      <path className={css.glow} d="M62 112L30 20h160l-32 92Z" fill="#FFF2C6" />
      <Burst y={110} kind="chest" />
      <g className={css.hinge}>
        <path d="M36 112V96c0-32 22-50 50-50h48c28 0 50 18 50 50v16Z" fill="#5B4B9A" {...S} />
        <path d="M66 110V92c0-24 8-38 20-46M154 110V92c0-24-8-38-20-46" fill="none" stroke="#FFC93C" strokeWidth="9" />
        <path d="M61 110V90c0-22 8-37 18-43M71 110V93c0-24 10-40 21-47M159 110V90c0-22-8-37-18-43M149 110V93c0-24-10-40-21-47" fill="none" {...S} strokeWidth={2} />
        <path d={starPath(110, 78, 13)} fill="#FFC93C" {...S} />
        <path d={starPath(47, 88, 5)} fill="#FFF2C6" /><path d={starPath(173, 88, 5)} fill="#FFF2C6" />
      </g>
      <path d="M36 112h148v68a12 12 0 0 1-12 12H48a12 12 0 0 1-12-12Z" fill="#6B59B0" {...S} />
      <path d="M61 112h10v80H61zM149 112h10v80h-10zM36 112h148v11H36z" fill="#FFC93C" {...S} strokeWidth={2.4} />
      <path d={starPath(49, 158, 6)} fill="#FFF2C6" /><path d={starPath(171, 146, 6)} fill="#FFF2C6" />
      <path d={starPath(86, 172, 5)} fill="#A898E0" /><path d={starPath(136, 176, 5)} fill="#A898E0" />
      <g className={css.lock}>
        <path d="M86 116h48v24c0 15-12 24-24 28-12-4-24-13-24-28Z" fill="#FFE08A" {...S} />
        {seal ? <Initials text={seal} x={110} y={138} room={40} fill={INK} /> : <Heart x={110} y={139} r={10} fill="#F48FB1" />}
      </g>
    </>
  );
}

function Wax({ seal }: { seal: string }) {
  const half = (left: boolean) => (
    <g className={left ? css.crackL : css.crackR}>
      <g clipPath={`url(#wax-${left ? "l" : "r"})`}>
        <path d="M110 96c9-6 14 1 20 3 7 1 12 5 12 12 0 6 6 9 5 16-1 6-7 8-8 14-2 7-8 8-14 9-6 2-9 7-16 5-6-1-9-6-15-7-7-1-12-5-12-12 0-6-6-9-5-16 1-6 7-8 8-14 2-6 8-7 13-8 5 0 7-1 12-2Z" fill="#C8384E" {...S} />
        <circle cx="111" cy="126" r="21" fill="#D9546A" stroke="#93223A" strokeWidth="2.5" />
        {seal ? <Initials text={seal} x={111} y={126} room={34} fill="#FFE9C2" /> : <Heart x={111} y={126} r={11} fill="#FFE9C2" stroke="#93223A" />}
      </g>
    </g>
  );
  return (
    <>
      <defs>
        <clipPath id="wax-l"><path d="M60 80h52l-5 14 8 12-9 14 9 12-8 14 6 26H60Z" /></clipPath>
        <clipPath id="wax-r"><path d="M170 80h-58l-5 14 8 12-9 14 9 12-8 14 6 26h57Z" /></clipPath>
      </defs>
      <ellipse cx="110" cy="194" rx="84" ry="7" fill={INK} opacity=".13" />
      <path d="M22 84l88-58 88 58v98a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10Z" fill="#E8D3A8" {...S} />
      <g className={css.letter}>
        <rect x="38" y="64" width="144" height="104" rx="6" fill="#FFFDF8" {...S} />
        <path d="M56 88h70M56 102h108M56 116h92" fill="none" stroke="#D9CDE8" strokeWidth="4" strokeLinecap="round" />
        <Heart x={156} y={84} r={8} fill="#F48FB1" strokeWidth={2} />
      </g>
      <Burst y={96} kind="wax" />
      <path d="M22 86l88 60 88-60v96a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10Z" fill="#FFF4DC" {...S} />
      <path d="M26 188l66-54M194 188l-66-54" fill="none" {...S} strokeWidth={2.4} />
      <path d="M34 172q10-2 12-12q4 10 14 10M186 172q-10-2-12-12q-4 10-14 10" fill="none" stroke="#D9A441" strokeWidth="3" strokeLinecap="round" />
      <g className={css.flap}>
        <path d="M22 86c-1-6 2-10 8-10h160c6 0 9 4 8 10l-80 54c-5 3-11 3-16 0Z" fill="#FFF9EC" {...S} />
        <path d="M36 86l70 46c3 2 5 2 8 0l70-46" fill="none" stroke="#D9A441" strokeWidth="2.6" />
      </g>
      {half(true)}
      {half(false)}
    </>
  );
}

function Balloon({ seal }: { seal: string }) {
  return (
    <>
      <ellipse className={css.under} cx="110" cy="194" rx="46" ry="6" fill={INK} opacity=".13" />
      <Burst y={136} kind="balloon" />
      <g className={css.sky}>
        <path d="M110 128C98 106 74 98 66 78M110 128V70M110 128c12-22 36-30 44-50" fill="none" {...S} strokeWidth={2} />
        <Heart x={64} y={50} r={24} fill="#FFC8D6" />
        <Heart x={156} y={50} r={24} fill="#FFE08A" />
        <Heart x={110} y={36} r={30} fill="#FF8FAB" />
        <path d="M50 42c2-5 5-7 9-7M142 42c2-5 5-7 9-7" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        {seal ? <Initials text={seal} x={110} y={35} room={38} fill="#fff" /> : <path d="M92 25c2-6 6-9 11-9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />}
      </g>
      <g className={css.parcelL}>
        <path d="M110 128H72a7 7 0 0 0-7 7v45a7 7 0 0 0 7 7h38Z" fill="#E3B98A" {...S} />
        <path d="M66 152h44v9H66z" fill="#7FC8A9" {...S} strokeWidth={2.2} />
      </g>
      <g className={css.parcelR}>
        <path d="M110 128h38a7 7 0 0 1 7 7v45a7 7 0 0 1-7 7h-38Z" fill="#E3B98A" {...S} />
        <path d="M110 152h44v9h-44z" fill="#7FC8A9" {...S} strokeWidth={2.2} />
        <rect x="122" y="135" width="24" height="13" rx="2" fill="#FFF9F4" {...S} strokeWidth={2} />
        <Heart x={134} y={141} r={3.6} fill="#F48FB1" strokeWidth={1.4} />
      </g>
      <path className={css.knot} d="M110 128c-10-12-20-8-16 0 2 4 10 3 16 0 6 3 14 4 16 0 4-8-6-12-16 0Z" fill="#7FC8A9" {...S} strokeWidth={2.4} />
    </>
  );
}

const DRAW = { ribbon: Ribbon, chest: Chest, wax: Wax, balloon: Balloon };

/** A special gift box. `opening` plays it open once; `still` is for the small pictures in the picker. */
export default function GiftBox({ box, seal = "", opening, still, className }: { box: BoxId; seal?: string; opening?: boolean; still?: boolean; className?: string }) {
  const Box = DRAW[box];
  return (
    <svg viewBox="0 0 220 204" overflow="visible" aria-hidden className={`${className ?? ""} ${css.box} ${css[box]} ${opening ? css.open : still ? "" : css.idle}`}>
      <Box seal={seal} />
    </svg>
  );
}
