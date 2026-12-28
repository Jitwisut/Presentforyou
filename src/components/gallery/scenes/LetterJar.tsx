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
      <g transform="translate(-8 -16)">
      <path d="M50 78H180Q214 98 214 140V262Q214 306 170 306H60Q16 306 16 262V140Q16 98 50 78Z" fill="#eef7ff" {...line} />
      <path d="M192 104Q206 118 206 142V262Q206 298 170 298H140Q190 290 190 246V140Q190 118 192 104Z" fill="#cfe3f8" />
      <path d="M34 246Q80 236 120 246T198 242V262Q198 292 168 292H62Q32 292 32 262Z" fill="#dfeefc" />
      {/* the letters are what the jar is for */}
      <g transform="translate(76 252) rotate(-10)">
        <g className={m.floaty} style={{ animationDelay: "120ms" }}>
          <rect x="-34" y="-23" width="68" height="46" rx="6" fill="#fff6ea" {...line} />
          <path d="M-32-20 0 6 32-20" {...line} />
          <Heart x={0} y={6} s={0.42} w={2.4} />
        </g>
      </g>
      <Star x={150} y={250} s={1.15} turn={12} fill="#a5dcf2" delay={260} />
      <Star x={112} y={186} s={1.5} turn={-8} fill="#f79ab8" delay={0} />
      <Star x={168} y={186} s={0.85} turn={16} fill="#c9b5f7" delay={420} />
      <Star x={56} y={188} s={0.9} turn={-14} fill="#ffcf57" delay={340} />
      <path d="M34 150Q34 118 54 104M34 176V170" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      <path d="M44 68H186Q190 82 180 88H50Q40 82 44 68Z" fill="#f58fab" {...line} />
      <rect x="40" y="22" width="150" height="50" rx="12" fill="#dda76a" {...line} />
      <path d="M44 54H186V60Q186 70 176 70H54Q44 70 44 60Z" fill="#c68b4d" />
      <path d="M56 34H122" stroke="#f3cf9f" strokeWidth="6" strokeLinecap="round" />
      <rect x="40" y="22" width="150" height="50" rx="12" {...line} />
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
