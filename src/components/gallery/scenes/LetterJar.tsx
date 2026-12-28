import { Render } from "../Covers";
import { Heart, line } from "./parts";
import m from "../motion.module.css";

const STAR = "M0-20 6-7 20-5 10 5 12 19 0 12-12 19-10 5-20-5-6-7Z";

function Star({ x, y, s, turn, fill, delay }: { x: number; y: number; s: number; turn: number; fill: string; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <path className={m.floaty} style={{ animationDelay: `${delay}ms` }} d={STAR} fill={fill} {...line} strokeWidth={3 / s} />
    </g>
  );
}

export default function LetterJar() {
  return (
    <svg viewBox="0 0 260 292" preserveAspectRatio="xMidYMax meet" fill="none">
      <Render part="jar" x="0" y="0" width="260" height="292" preserveAspectRatio="xMidYMax meet" />
      <Star x={34} y={90} s={.57} turn={-8} fill="#f79ab8" delay={0} />
      <Star x={59} y={45} s={.4} turn={16} fill="#c9b5f7" delay={420} />
      <Star x={202} y={40} s={.52} turn={-14} fill="#ffcf57" delay={340} />
      <g transform="translate(61 22) scale(.62)">
      <g className={m.tag}>
        <path d="M190 82Q206 98 214 122" {...line} />
        <path d="M206 118 236 110 262 176Q264 182 258 184L222 198Q216 200 214 194L200 132Z" fill="#fff6e6" {...line} />
        <circle cx="219" cy="126" r="4" fill="#dda76a" {...line} strokeWidth={2.4} />
        <Heart x={233} y={160} s={0.62} turn={-18} w={2.6} />
      </g>
      <path d="M186 80Q160 52 156 70Q154 88 186 80Q216 50 220 68Q222 88 186 80Q174 96 162 104M186 80Q200 92 204 106" fill="#f58fab" {...line} />
      <circle cx="186" cy="80" r="8" fill="#f9a9bf" {...line} />
      </g>
    </svg>
  );
}
