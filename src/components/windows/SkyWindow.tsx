import { useId, type ComponentProps, type ReactNode } from "react";
import type { Seat, Spot, Star } from "@/lib/windows";
import { StarGlyph } from "./StarShape";

export const INK = "#3B2F4A";
/** how wide a star is in a sky of 100 units */
export const STAR = 13.5;
const NIGHT = "#2B2154", DUSK = "#5A4894", GLOW = "#8F78CE", CITY = "#241C40", LIT = "#FFD873";

/** Fixed pinpricks, far smaller and fainter than any star, the same on both phones. */
const DOTS = [[6, 9], [17, 31], [29, 6], [38, 44], [44, 17], [57, 8], [63, 33], [71, 19], [83, 7], [94, 26], [9, 55], [22, 72], [35, 63], [51, 78], [68, 61], [79, 47], [91, 68], [13, 89], [41, 93], [74, 85], [88, 91], [54, 52], [3, 38], [97, 49]];

export function Dots({ height = 100 }: { height?: number }) {
  return (
    <g fill="#fff" opacity=".4" aria-hidden>
      {DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={(y * height) / 100} r={i % 3 ? 0.35 : 0.55} />)}
    </g>
  );
}

/** A full moon asleep: bigger than any star, and the only thing in the sky with a face. */
export function Moon({ x, y, r = 9 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`} aria-hidden>
      {/* a low moon gets a tighter halo, so the city never slices it flat */}
      <circle r={Math.min(14, ((100 - y) * 10) / r)} fill="#FFF2C6" opacity=".18" />
      <circle r="10" fill="#FFF2C6" stroke={INK} strokeWidth="1" />
      <g fill="#F2DC98"><circle cx="-4.5" cy="-5" r="1.8" /><circle cx="5" cy="-4" r="1.2" /><circle cx="3.5" cy="6" r="1.5" /></g>
      <path d="M-6-.5q2 2.2 4 0M2-.5q2 2.2 4 0M-1.5 4.2q1.5 1.2 3 0" fill="none" stroke={INK} strokeWidth="1" strokeLinecap="round" />
      <g fill="#F48FB1" opacity=".6"><ellipse cx="-6" cy="2.8" rx="1.6" ry="1" /><ellipse cx="6" cy="2.8" rx="1.6" ry="1" /></g>
    </g>
  );
}

/** Two clouds people can tell apart in words: the big puffy one and the long thin one. */
const CLOUDS = [
  "M-11 7C-16 7-16 0-11-.5-12-7-4-9-2-5 0-11 10-10 9.5-3 15-4 17 7 11 7Z",
  "M-18 3.5C-21 3.5-21-1-17-1-16-3.5-12-3.5-10-1.5-8-3-3-3-1-1.5 2-4 8-3.5 10-1 14-2.5 18-1 17.5 1.5 20 2 20 3.5 17 3.5Z",
];
export function Clouds({ clouds }: { clouds: [Spot, Spot] }) {
  return (
    <g aria-hidden>
      {clouds.map(([x, y], i) => (
        // nudged in from the sides so the whole cloud shows; both phones do the same
        <path key={i} d={CLOUDS[i]} transform={`translate(${Math.min(i ? 80 : 84, Math.max(i ? 20 : 16, x * 100))} ${y * 100})`} fill="#C9BCF2" opacity=".55" stroke="#EFE9FF" strokeWidth=".6" />
      ))}
    </g>
  );
}

/** The stars of a figure with the lines between them. A line whose star is missing is left out. */
export function Figure({ stars, lines = [], size = STAR, draw, delay = 0 }: { stars: (Star | null)[]; lines?: [number, number][]; size?: number; draw?: boolean; delay?: number }) {
  return (
    <>
      {lines.map(([a, b], i) => {
        const from = stars[a], to = stars[b];
        if (!from || !to) return null;
        return <line key={i} x1={from.at[0] * 100} y1={from.at[1] * 100} x2={to.at[0] * 100} y2={to.at[1] * 100} stroke="#FFF2C6" strokeWidth="1.1" strokeLinecap="round" pathLength={1}
          className={draw ? "sky-draw" : undefined} style={draw ? { animationDelay: `${delay + i * 0.16}s` } : undefined} />;
      })}
      {stars.map((s) => s && <g key={s.kind} transform={`translate(${s.at[0] * 100} ${s.at[1] * 100})`}><StarGlyph kind={s.kind} size={size} /></g>)}
    </>
  );
}

/** Rendered once by each screen that draws lines in. Without motion the lines are simply there. */
export function DrawStyle() {
  return <style>{`@media (prefers-reduced-motion: no-preference) { .sky-draw { stroke-dasharray: 1; animation: sky-draw .5s ease-out both; } } @keyframes sky-draw { from { stroke-dashoffset: 1; opacity: 0; } 1% { opacity: 1; } to { stroke-dashoffset: 0; } }`}</style>;
}

const lit = (at: [number, number][]) => at.map(([x, y], i) => <rect key={i} x={x} y={y} width="1.4" height="1.8" rx=".3" fill={LIT} />);

/** The city under the window, 100 wide, standing on y = 20. Each seat has its own. */
export function Skyline({ seat }: { seat: Seat }) {
  if (seat === 0) {
    // towers and a temple roof
    return (
      <g aria-hidden>
        <path fill={CITY} d="M0 20V11h7V7h8v13h3V9l4-3 4 3v11h3v-7h9v7ZM100 20V10h-6V6h-9v14h-3v-8h-8v8h-3v-5h-6v5Z" />
        <path fill={CITY} d="M36 20v-6h-3l7-4h-2.5l8-4.5L50 1l4.5 4.5L62.5 10H60l7 4h-3v6Z" />
        <path fill="none" stroke={LIT} strokeWidth=".5" strokeLinejoin="round" d="M33 14l7-4M60 10l7 4M38 10l8-4.5L50 1l4 4.5L62 10" />
        <path fill={LIT} d="M47.5 20v-4.5q2.5-3 5 0V20Z" />
        {lit([[2, 13], [5, 16], [9, 10], [12, 13], [9, 16], [21, 11], [21, 15], [30, 16], [96, 12], [88, 9], [91, 12], [88, 15], [76, 15], [79, 17], [68, 17]])}
      </g>
    );
  }
  // low houses, a bridge over water and round trees
  return (
    <g aria-hidden>
      <path fill={CITY} d="M2 20v-6l7-6 7 6v6ZM19 20v-5l6-5 6 5v5ZM75 20v-6l5.5-5 5.5 5v6Z" />
      <path fill="none" stroke={CITY} strokeWidth="2.2" d="M32 17q17-13 36 0" />
      <path fill="none" stroke={CITY} strokeWidth=".8" d="M38 13.5V18M44 11.2V18M50 10.5V18M56 11.2V18M62 13.5V18" />
      <path fill={CITY} d="M30 20v-3.5h40V20Z" />
      <path stroke="#B9A8EE" strokeWidth=".5" strokeLinecap="round" d="M37 18.5h7M52 19h9" />
      <g fill={CITY}><circle cx="90.5" cy="12.5" r="4.5" /><circle cx="96" cy="14.5" r="3.8" /><circle cx="71" cy="15.5" r="3.2" /><path d="M90 20h1.2v-6H90ZM95.4 20h1.2v-4h-1.2ZM70.4 20h1.2v-3h-1.2Z" /></g>
      {lit([[5, 14], [11.5, 14], [8, 17], [22, 15.5], [26.5, 15.5], [78, 14.5], [82, 14.5]])}
    </g>
  );
}

interface Props {
  seat: Seat;
  city?: string;
  moon: Spot;
  clouds: [Spot, Spot];
  /** drawn in the square sky, 100 by 100 */
  children?: ReactNode;
  /** given: this window is the one being played, so its square carries data-sky and takes the taps */
  sky?: ComponentProps<"div">;
}

export default function SkyWindow({ seat, city, moon, clouds, children, sky }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div className="w-full">
      <div className="rounded-t-[26px] rounded-b-lg border-2 border-ink bg-peach p-1.5">
        <div className="overflow-hidden rounded-t-[20px] rounded-b-sm border-2 border-ink">
          <div {...sky} {...(sky && { "data-sky": "" })} className={`relative aspect-square w-full ${sky?.className ?? ""}`}>
            <svg viewBox="0 0 100 100" className="block h-full w-full" {...(!sky && { "aria-hidden": true })}>
              <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={NIGHT} /><stop offset="1" stopColor={DUSK} /></linearGradient></defs>
              <rect width="100" height="100" fill={`url(#${id})`} />
              <Dots />
              <Clouds clouds={clouds} />
              <Moon x={moon[0] * 100} y={moon[1] * 100} />
              {children}
            </svg>
          </div>
          <svg viewBox="0 0 100 20" className="block w-full" aria-hidden>
            <defs><linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={DUSK} /><stop offset="1" stopColor={GLOW} /></linearGradient></defs>
            <rect width="100" height="20" fill={`url(#${id}b)`} />
            <Skyline seat={seat} />
          </svg>
        </div>
      </div>
      {/* the sill */}
      <p className="-mx-1 truncate rounded-md border-2 border-ink bg-butter px-2 text-center text-xs font-bold leading-5">{city || <span aria-hidden>✦</span>}</p>
    </div>
  );
}
