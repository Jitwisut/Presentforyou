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
        <path d="M20 200Q92 166 156 182T294 198V270H20Z" fill="#fff" {...line} />
        <path d="M64 226Q150 200 254 216 232 248 200 258H110Q80 246 64 226Z" fill="#e3effb" />
        </g>
        {/* tree */}
        <rect x="195" y="190" width="14" height="16" fill="#b9794c" {...line} strokeWidth={2.6} />
        <path d="M202 86 228 122H216L238 154H224L244 192H160L180 154H166L188 122H176Z" fill="#4fae7c" {...line} />
        <path d="M202 90 224 121H212L233 153H219L239 189H206Q216 140 202 90Z" fill="#379066" />
        <path d="M202 70l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="#ffd54d" {...line} strokeWidth={2.6} />
        {/* snowman */}
        <path d="M78 176 56 158M136 176 152 160" {...line} stroke="#8b5a36" strokeWidth={4} />
        <circle cx="107" cy="196" r="32" fill="#fff" {...line} />
        <path d="M128 174A32 32 0 0 1 92 224Q124 220 128 174Z" fill="#dfeafa" />
        <circle cx="107" cy="140" r="28" fill="#fff" {...line} />
        <path d="M82 156Q107 172 132 156L134 168Q107 186 80 168Z" fill="#f4849f" {...line} />
        <path d="M88 172 82 198 98 202 100 178Z" fill="#f4849f" {...line} />
        <path d="M81 126Q84 92 108 92 131 92 133 126Z" fill="#ef6b83" {...line} />
        <rect x="76" y="118" width="62" height="13" rx="6.5" fill="#fff" {...line} />
        <circle cx="107" cy="88" r="8" fill="#fff" {...line} />
        <circle cx="98" cy="141" r="3" fill="#3f2a52" /><circle cx="117" cy="141" r="3" fill="#3f2a52" />
        <path d="M107 145l12 3-12 3z" fill="#ff9d3f" /><path d="M101 153Q107 158 113 153" {...line} strokeWidth={2.4} />
        <circle cx="90" cy="149" r="4" fill="#f9b3c6" /><circle cx="125" cy="150" r="4" fill="#f9b3c6" />
        <circle cx="110" cy="194" r="2.6" fill="#3f2a52" /><circle cx="110" cy="206" r="2.6" fill="#3f2a52" />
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
