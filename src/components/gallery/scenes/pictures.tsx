"use client";

import { Render, source, useVariant } from "../Covers";
import { Heart, INK, Spark, line } from "./parts";
import m from "../motion.module.css";
import s from "../gallery.module.css";

function Petal({ x, y, turn, fill, delay }: { x: number; y: number; turn: number; fill: string; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path className={m.petal} style={{ animationDelay: `${delay}ms` }} d="M0 0Q-18-14-8-32 0-38 8-32 18-14 0 0Z" fill={fill} {...line} strokeWidth={3.4} />
    </g>
  );
}

export function FlowerPot() {
  return (
    <>
      <svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMax meet" className={m.hop}>
        <Render part="bouquet" width="400" height="420" preserveAspectRatio="xMidYMax meet" />
      </svg>
      <svg className={s.scatter} viewBox="0 0 400 420" preserveAspectRatio="xMidYMax meet" fill="none">
        <Petal x={42} y={398} turn={62} fill="#f9b4ca" delay={0} />
        <Petal x={352} y={404} turn={-70} fill="#ffdc7d" delay={260} />
        <Petal x={26} y={204} turn={-24} fill="#cbb8f7" delay={480} />
        <Petal x={378} y={178} turn={30} fill="#f9b4ca" delay={160} />
      </svg>
    </>
  );
}

function Flame({ x, y, k, delay }: { x: number; y: number; k: number; delay: number }) {
  return (
    <g visibility={x < 0 ? "hidden" : "visible"} transform={`translate(${x} ${y}) scale(${k})`}>
      <g className={m.flame} style={{ animationDelay: `${delay}ms` }}>
        <path d="M0 2C-31-3-25-30 0-60 25-30 31-3 0 2Z" fill="#ffb02e" {...line} strokeWidth={6 / k} />
        <path d="M0-3C-17-6-14-20 0-38 14-20 17-6 0-3Z" fill="#fff0a3" />
      </g>
    </g>
  );
}

// Candle positions in each render's native coordinates. The printed cake and
// its animated flames share one viewBox, including in the narrow phone tile.
const cakes = [
  { w: 1246, h: 849, k: .97, tips: [[493, 94], [623, 80], [751, 94]] },
  { w: 816, h: 847, k: .73, tips: [[318, 70], [408, 62], [498, 70]] },
  { w: 814, h: 562, k: .73, tips: [[-100, 0], [407, 64], [-100, 0]] },
  { w: 760, h: 520, k: .6, tips: [[302, 55], [380, 47], [456, 55]] },
  { w: 652, h: 820, k: .44, tips: [[287, 37], [326, 32], [364, 37]] },
  { w: 760, h: 529, k: .6, tips: [[302, 55], [380, 46], [457, 55]] },
];
export function Cake() {
  const { images, active } = useVariant("cake");
  return images.map((index, layer) => {
    const { w, h, k, tips } = cakes[index];
    return (
      <svg key={layer} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax meet" fill="none"
        className={s.variant} opacity={Number(active === layer)}>
        <image href={source("cake", index)} width={w} height={h} />
        {tips.map(([x, y], i) => <Flame key={i} x={x} y={y} k={k} delay={110 * i} />)}
      </svg>
    );
  });
}

export function Bear() {
  return (
    <svg viewBox="0 0 430 510" preserveAspectRatio="xMidYMax meet" fill="none">
      <g className={m.hug}>
        <Render part="doll" x="0" y="22" width="430" height="488" preserveAspectRatio="xMidYMax meet" />
        <Heart x={54} y={52} s={1.05} turn={-16} w={5.5} className={m.loveA} />
        <Heart x={375} y={35} s={.8} turn={18} w={5.5} fill="#ffb3c8" className={m.loveB} />
      </g>
    </svg>
  );
}

export function PhotoStrip() {
  return (
    <svg viewBox="0 0 467 513" fill="none">
      <g className={m.lift}>
        <Render part="booth" width="467" height="513" />
        <g className={m.flash}>
          <Spark x={135} y={116} s={2.6} fill="white" />
          <Spark x={350} y={82} s={1.4} fill="white" />
        </g>
      </g>
    </svg>
  );
}

export function LoveLetter() {
  return (
    <svg viewBox="0 0 389 404" preserveAspectRatio="xMidYMax meet" fill="none">
      <g className={m.rise}>
        <Render part="ask" width="389" height="404" />
        <Heart x={36} y={96} s={1.2} turn={-20} w={5} className={m.loveA} />
        <Heart x={346} y={62} s={1.15} turn={18} w={5} className={m.loveB} />
        <Spark x={70} y={22} s={1.3} className={m.twinkleBox} />
        <Spark x={355} y={176} s={1.2} className={m.twinkleBox} />
      </g>
    </svg>
  );
}

/** The bow under the section title. */
export function Bow() {
  return (
    <svg className={s.bow} viewBox="0 0 320 36" fill="none" aria-hidden>
      <path d="M4 19Q46 6 88 16T148 17M172 17Q190 26 232 16T316 19" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M160 17Q134-4 132 11 131 26 160 17 186-4 188 11 189 26 160 17Q150 24 144 33M160 17Q170 24 176 33" fill="#ffc3d4" {...line} strokeWidth={2.6} />
      <circle cx="160" cy="17" r="4.5" fill="#f79ab8" {...line} strokeWidth={2.6} />
    </svg>
  );
}
