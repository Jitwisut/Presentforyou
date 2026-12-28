import { line } from "./parts";
import m from "../motion.module.css";

/** Leaf that starts at 0,0 and points right; flip and turn it into place. */
function Leaf({ x, y, turn, s = 1, flip = false, delay = 0 }: { x: number; y: number; turn: number; s?: number; flip?: boolean; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${turn})`}>
      <g className={m.leaf} style={{ animationDelay: `${delay}ms` }}>
        <path d="M0 0Q18-34 78-24Q56 22 0 0Z" fill="#7cc48b" {...line} strokeWidth={3 / s} />
        <path d="M6 1Q44 14 74-22Q42-8 6 1Z" fill="#5fae74" />
        <path d="M4-1Q36-8 62-19" fill="none" {...line} strokeWidth={2 / s} />
      </g>
    </g>
  );
}

export default function Plant() {
  return (
    <svg viewBox="0 0 176 386" preserveAspectRatio="xMidYMax meet" fill="none">
      <g transform="translate(-26 -4)">
      <g className={m.sway}>
        <path d="M100 286Q92 210 116 150Q124 110 112 66" {...line} strokeWidth={8} />
        <path d="M100 286Q92 210 116 150Q124 110 112 66" stroke="#4f9a63" strokeWidth="3" strokeLinecap="round" />
        <Leaf x={101} y={234} turn={-10} s={0.82} delay={0} />
        <Leaf x={99} y={218} turn={-8} s={0.84} flip delay={90} />
        <Leaf x={114} y={158} turn={-18} s={1.02} delay={180} />
        <Leaf x={117} y={142} turn={-4} s={1} flip delay={270} />
        <g className={m.bloom}>
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="112" cy="27" rx="15" ry="18" transform={`rotate(${r} 112 52)`} fill={r % 120 ? "#f79ab8" : "#fbb4ca"} {...line} />
          ))}
          <circle cx="112" cy="52" r="15" fill="#ffd766" {...line} />
          <path d="M104 50Q106 43 113 43" stroke="#fff6d8" strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
      <path d="M44 306H160L146 384Q145 388 140 388H64Q59 388 58 384Z" fill="#e58a5c" {...line} />
      <path d="M128 308H158L145 386H118Q128 350 128 308Z" fill="#d0713f" />
      <path d="M44 306H160L146 384Q145 388 140 388H64Q59 388 58 384Z" {...line} />
      <rect x="34" y="280" width="136" height="30" rx="8" fill="#f2a072" {...line} />
      <path d="M46 291H92" stroke="#ffd3b4" strokeWidth="5" strokeLinecap="round" />
      <path d="M84 344Q88 338 94 344M112 344Q116 338 122 344M98 353Q103 360 108 353" {...line} strokeWidth={2.8} />
      <ellipse cx="79" cy="353" rx="6" ry="4" fill="#f7a08c" /><ellipse cx="127" cy="353" rx="6" ry="4" fill="#ee8b74" />
      </g>
    </svg>
  );
}
