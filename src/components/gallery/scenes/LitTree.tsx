import { Render } from "../Covers";
import { Spark, line } from "./parts";
import m from "../motion.module.css";

/** Garland bulbs, top to bottom: they light in this order. */
const BULBS = [[191, 113], [218, 117], [245, 113], [173, 189], [196, 196], [219, 198], [242, 196], [265, 189], [155, 268], [180, 276], [206, 280], [232, 280], [258, 276], [283, 268]];
const COLORS = ["#ffd95c", "#ffb3c8", "#fff0b0", "#a5dcf2"];

export default function LitTree() {
  return (
    <svg viewBox="0 2 350 348" preserveAspectRatio="xMaxYMax meet" fill="none">
      <g transform="translate(-40 0)">
        <Render part="tree" x="73" y="32" width="290" height="316" preserveAspectRatio="xMidYMax meet" />
        {BULBS.map(([x, y], i) => (
          <g key={i} className={m.bulb} style={{ animationDelay: `${150 + i * 95}ms` }}>
            <circle cx={x} cy={y} r="12" fill={COLORS[i % 4]} fillOpacity=".28" />
            <circle cx={x} cy={y} r="5" fill={COLORS[i % 4]} />
          </g>
        ))}
        <path className={m.star} d="M218 4 227 24 249 26 232 40 238 62 218 50 198 62 204 40 187 26 209 24Z" fill="#ffd54d" {...line} />
      </g>
      <Spark x={318} y={62} s={0.9} fill="#fff0b0" className={m.twinkleBox} />
      <Spark x={330} y={170} s={0.7} fill="#fff0b0" className={m.twinkleBox} />
      <Spark x={64} y={176} s={0.8} fill="#fff0b0" className={m.twinkleBox} />
    </svg>
  );
}
