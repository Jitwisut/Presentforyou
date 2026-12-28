import { Render } from "../Covers";
import { Heart, Spark, line } from "./parts";
import m from "../motion.module.css";

const FLAKES = [[84, 120, 4], [112, 74, 5], [150, 56, 4], [196, 82, 5], [226, 118, 4], [236, 164, 5], [70, 170, 5], [160, 108, 4], [132, 142, 3.5], [212, 58, 3.5], [104, 104, 3], [184, 130, 3]];

export default function SnowGlobe() {
  return (
    <svg viewBox="0 0 266 316" preserveAspectRatio="xMidYMax meet" fill="none">
      <g transform="translate(-22 -14)">
      <g className={m.shake}>
        <circle cx="155" cy="142" r="124" fill="#a9d3f5" {...line} />
        <path d="M250 62A124 124 0 0 1 84 243Q190 246 232 160 256 110 250 62Z" fill="#8fc1ea" />
        <clipPath id="gallery-globe"><circle cx="155" cy="142" r="124" /></clipPath>
        <g clipPath="url(#gallery-globe)">
          <Render part="globe" x="31" y="18" width="248" height="248" preserveAspectRatio="xMidYMax meet" />
        </g>
        <g fill="#fff">
          {FLAKES.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} className={m.flake} style={{ animationDelay: `${(i * 137) % 700}ms` }} />)}
        </g>
        <circle cx="155" cy="142" r="124" {...line} strokeWidth={3.4} />
        <path d="M52 118Q64 66 108 42M46 150V140" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
        <path d="M50 262H260L276 312Q279 328 262 328H48Q31 328 34 312Z" fill="#ee6d82" {...line} />
        <path d="M236 280H266L273 312Q276 325 262 325H214Q236 312 236 280Z" fill="#d6506b" />
        <path d="M50 262H260L276 312Q279 328 262 328H48Q31 328 34 312Z" {...line} />
        <rect x="38" y="246" width="234" height="28" rx="10" fill="#ffcf5c" {...line} />
        <path d="M54 256H138" stroke="#fff0bd" strokeWidth="5" strokeLinecap="round" />
        <Heart x={155} y={304} s={0.66} fill="#ffe08a" />
      </g>
      <Spark x={38} y={36} s={0.9} className={m.twinkleBox} />
      <Spark x={274} y={44} s={0.95} className={m.twinkleBox} />
      </g>
    </svg>
  );
}
