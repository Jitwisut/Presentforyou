import { Heart, Spark, line } from "./parts";
import m from "../motion.module.css";

export default function OpenCard() {
  return (
    <svg viewBox="0 0 340 320" preserveAspectRatio="xMidYMid meet" fill="none">
      <g transform="rotate(-8 170 176)">
        {/* back cover: gives the card its thickness */}
        <path d="M168 66H310Q320 66 320 76V284Q320 294 310 294H168Z" fill="#c9b9d6" {...line} />
        <path d="M168 58H304Q316 58 316 70V272Q316 284 304 284H168Z" fill="#ffc3d4" {...line} />
        <path d="M168 58H188Q178 170 188 284H168Z" fill="#f4a3bc" />
        <Heart x={242} y={106} s={0.95} fill="#fff" />
        <path d="M200 156Q212 142 224 156M260 156Q272 142 284 156" {...line} strokeWidth={4} />
        <path d="M230 172Q242 196 254 172Z" fill="#ef6b8e" {...line} />
        <ellipse cx="204" cy="176" rx="13" ry="8" fill="#f78fac" /><ellipse cx="282" cy="176" rx="13" ry="8" fill="#f78fac" />
        <path d="M196 246Q244 262 296 242" stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" />
        <g className={m.page}>
          <path d="M168 66H32Q22 66 22 76V284Q22 294 32 294H168Z" fill="#c9b9d6" {...line} />
          <path d="M168 58H34Q22 58 22 70V272Q22 284 34 284H168Z" fill="#fffaf2" {...line} />
          <path d="M168 58H150Q160 170 150 284H168Z" fill="#f0dfd6" />
          <g className={m.writing}>
            <Heart x={92} y={120} s={1.25} />
            <path d="M54 176H132M54 200H132M54 224H104" stroke="#f7b0c4" strokeWidth="7" strokeLinecap="round" />
          </g>
          <g className={m.cover}>
            <path d="M168 58H34Q22 58 22 70V272Q22 284 34 284H168Z" fill="#f79ab8" {...line} />
            <path d="M154 70H44Q34 70 34 80V262Q34 272 44 272H154Z" stroke="#ffe0e9" strokeWidth="3" strokeDasharray="7 7" />
            <Heart x={94} y={172} s={1.9} fill="#fff" />
          </g>
        </g>
        <path d="M168 58V284" {...line} />
        <Spark x={146} y={252} s={0.85} className={m.twinkleBox} />
      </g>
      <Heart x={92} y={28} s={0.95} turn={-12} className={m.beat} />
      <Spark x={186} y={26} s={1.2} className={m.twinkleBox} />
      <Spark x={318} y={104} s={0.9} className={m.twinkleBox} />
      <Spark x={16} y={176} s={0.85} className={m.twinkleBox} />
    </svg>
  );
}
