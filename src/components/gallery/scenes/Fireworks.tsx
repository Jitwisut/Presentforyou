import { Heart, INK, Spark, line } from "./parts";
import m from "../motion.module.css";

const CX = 236, CY = 162;
/** One streak: thin at the heart, round at the tip, bending down like a real burst. */
function streak(angle: number, from: number, length: number, width: number, drop: number) {
  const a = (angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), n = (v: number) => v.toFixed(1);
  const at = (r: number, side: number, fall: number) => `${n(CX + c * r - s * side)} ${n(CY + s * r + c * side + fall)}`;
  const end = from + length, mid = from + length * 0.6, h = width / 2;
  return `M${at(from, 0, 0)}Q${at(mid, -h * 1.05, -drop * 0.15)} ${at(end, -h, drop)}A${h} ${h} 0 0 1 ${at(end, h, drop)}Q${at(mid, h * 1.05, -drop * 0.15 + 2)} ${at(from, 0, 0)}Z`;
}
const PINK = "#f8a5bd", BUTTER = "#ffe28c", CREAM = "#fff3da";
const LONG: [number, number, number, string][] = [
  [-92, 108, 4, BUTTER], [-116, 112, 8, PINK], [-67, 104, 8, CREAM], [-140, 144, 22, BUTTER], [-41, 140, 22, PINK],
  [-162, 172, 34, PINK], [-19, 160, 34, BUTTER], [176, 164, 56, BUTTER], [3, 156, 56, PINK],
  [150, 130, 40, PINK], [30, 128, 40, CREAM], [122, 92, 22, BUTTER], [58, 92, 22, PINK],
];
const SHORT = [-105, -80, -130, -55, -153, -29, -175, -6, 162, 18, 137, 43];

export default function Fireworks() {
  return (
    <svg viewBox="0 0 440 352" preserveAspectRatio="xMinYMax meet" fill="none">
      <g transform="translate(-14 -8)">
      <path d="M52 358A196 196 0 1 1 420 358Z" fill="#342d5c" {...line} />
      <path d="M68 330A178 178 0 0 1 124 152" stroke="#4b4380" strokeWidth="9" strokeLinecap="round" />
      <path d="M229 196Q236 262 224 358H252Q240 262 243 196Z" fill="#ffd9b8" stroke={INK} strokeWidth="2.6" />
      <g className={m.burst}>
        {LONG.map(([a, len, drop, fill], i) => (
          <path key={a} className={m.streak} style={{ animationDelay: `${(i % 4) * 45}ms` }} d={streak(a, 34, len, i % 3 ? 23 : 20, drop)} fill={fill} {...line} strokeWidth={2.8} />
        ))}
        {SHORT.map((a, i) => (
          <path key={a} className={m.streak} style={{ animationDelay: `${120 + (i % 3) * 50}ms` }} d={streak(a, 52, 34, 7, 2)} fill={i % 2 ? PINK : BUTTER} />
        ))}
      </g>
      <Heart x={CX} y={CY + 2} s={1.42} fill="#f9a3bb" className={m.beat} />
      <g fill="#ffe9c9" className={m.twinkle} style={{ animationDelay: ".35s" }}>
        <path d="M112 262l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM330 306l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM166 292l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <circle cx="88" cy="300" r="2.5" /><circle cx="300" cy="280" r="2.5" /><circle cx="196" cy="318" r="2.5" /><circle cx="398" cy="222" r="2.5" />
      </g>
      <path d="M46 358Q28 336 44 318Q42 286 78 290Q104 268 130 292Q156 290 160 316Q186 316 190 340Q206 344 204 358Z" fill="#fff1de" {...line} />
      <path d="M58 312Q68 302 82 308M122 316Q134 312 140 322" stroke="#f3d3b4" strokeWidth="4" strokeLinecap="round" />
      <path d="M262 358Q262 340 282 338Q290 312 322 318Q344 288 380 304Q410 298 418 324Q438 326 436 358Z" fill="#fff1de" {...line} />
      <path d="M342 322Q354 310 370 318M398 336Q408 332 416 340" stroke="#f3d3b4" strokeWidth="4" strokeLinecap="round" />
      <Spark x={30} y={58} className={m.twinkleBox} />
      <Spark x={14} y={288} s={0.8} className={m.twinkleBox} />
      <Spark x={434} y={78} s={0.9} className={m.twinkleBox} />
      </g>
    </svg>
  );
}
