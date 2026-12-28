import Image from "next/image";
import type { ReactNode } from "react";
import { Heart, INK, Spark, line } from "./parts";
import m from "../motion.module.css";
import s from "../gallery.module.css";

/**
 * A picture with moving parts drawn over it. Both fill the same box with the same fit, so the parts stay
 * where they belong at any size. The gallery hides its pictures from screen readers (the title says the same);
 * `alt` is there for image search. `align` is where the picture sits when the box is wider or taller than it is.
 */
function Picture({ file, alt, w, h, align = "xMidYMax", motion = "", children }: {
  file: string; alt: string; w: number; h: number; align?: "xMidYMax" | "xMidYMid" | "xMaxYMid"; motion?: string; children?: ReactNode;
}) {
  const position = { xMidYMax: "50% 100%", xMidYMid: "50% 50%", xMaxYMid: "100% 50%" }[align];
  return (
    <span className={`${s.picture} ${motion}`}>
      <Image src={`/gallery/${file}.webp`} alt={alt} width={w} height={h} unoptimized draggable={false} style={{ objectPosition: position }} />
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={`${align} meet`} fill="none">{children}</svg>
    </span>
  );
}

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
      <Picture file="pot" alt="ช่อดอกไม้ 3D" w={466} h={622} motion={m.hop} />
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
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <g className={m.flame} style={{ animationDelay: `${delay}ms` }}>
        <path d="M0 2C-31-3-25-30 0-60 25-30 31-3 0 2Z" fill="#ffb02e" {...line} strokeWidth={6 / k} />
        <path d="M0-3C-17-6-14-20 0-38 14-20 17-6 0-3Z" fill="#fff0a3" />
      </g>
    </g>
  );
}

export function Cake() {
  return (
    <Picture file="cake" alt="เค้กวันเกิด" w={439} h={565}>
      <Flame x={156} y={93} k={0.86} delay={0} />
      <Flame x={227} y={62} k={0.98} delay={110} />
      <Flame x={296} y={93} k={0.86} delay={220} />
    </Picture>
  );
}

export function Bear() {
  return (
    <Picture file="bear" alt="ตุ๊กตาถัก" w={430} h={446} motion={m.hug}>
      <Heart x={76} y={-6} s={1.05} turn={-16} w={5.5} className={m.loveA} />
      <Heart x={368} y={-26} s={0.8} turn={14} w={5.5} fill="#ffb3c8" className={m.loveB} />
    </Picture>
  );
}

export function PhotoStrip() {
  return (
    <Picture file="strip" alt="โฟโต้บูธ" w={467} h={513} align="xMidYMid" motion={m.lift}>
      <g fill="#fff">
        <path className={m.flash} d="M132 58Q132 48 142 46L304 34Q316 34 318 44L328 142Q328 154 318 156L152 172Q142 172 140 162Z" />
        <path className={m.flash} style={{ animationDelay: ".25s" }} d="M146 196Q146 186 156 184L322 172Q330 172 332 182L336 284 326 296 168 314Q156 314 154 302Z" />
        <path className={m.flash} style={{ animationDelay: ".5s" }} d="M160 340Q160 330 170 328L334 316Q344 316 346 326L356 438 344 452 188 468Q176 468 174 458Z" />
      </g>
    </Picture>
  );
}

export function LoveLetter() {
  return (
    <Picture file="letter" alt="บอกรัก" w={389} h={404} motion={m.rise}>
      <Heart x={4} y={96} s={1.5} turn={-20} w={5} className={m.loveA} />
      <Heart x={392} y={62} s={1.15} turn={18} w={5} className={m.loveB} />
      <Spark x={70} y={22} s={1.3} className={m.twinkleBox} />
      <Spark x={418} y={176} s={1.2} className={m.twinkleBox} />
    </Picture>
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
