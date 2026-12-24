import { useId, type Ref } from "react";
import { PLANKS, type Seat, type Star } from "@/lib/windows";
import { FUR } from "./Face";
import { Dots, Figure, INK, Moon, Skyline } from "./SkyWindow";

/* The one picture of stage 3, 360 by 240. It is also what gets saved, so it must stand on its own:
   plain svg attributes only, no classes, no fonts, no text, ids only of its own. */

/** where the deck lies, and where the two shores end */
const DECK = 176, SHORE = 62, MID = 180;
const STEP = (MID - SHORE) / PLANKS;

export interface Walker {
  at: number;
  walking?: boolean;
  hits?: number;
  /** marked as the player's own bear */
  me?: boolean;
  /** a wave on its way to this bear: ms until it hits, below 0 while it washes over */
  wave?: number | null;
  /** just knocked back */
  splash?: boolean;
}

interface Props {
  /** the pairs that lie, in order */
  planks: { straight: boolean }[];
  /** by seat; missing = both at home */
  walkers?: [Walker, Walker];
  /** how much of the glass is gone, 0 to 1; null = there is none */
  glass?: number | null;
  /** 0 = the bears stand apart, 1 = in each other's arms, grown big */
  meet?: number;
  /** the glass flying apart, 0 to 1 */
  shatter?: number;
  stars?: { stars: (Star | null)[]; lines: [number, number][] }[];
  /** marks what tests look for */
  hooks?: boolean;
  label: string;
  ref?: Ref<SVGSVGElement>;
}

/** Stands on [0, 0], about 48 high, facing the viewer. */
function Bear({ seat, happy, reach = 0 }: { seat: Seat; happy?: boolean; reach?: number }) {
  const { fur, muzzle } = FUR[seat], side = seat ? -1 : 1;
  // the arm towards the other one, which goes round them in the end
  const arm = `M${side * 8}-19Q${side * (13 + reach * 9)} ${-13 - reach * 6} ${side * (12 + reach * 10)} ${-9 - reach * 11}`;
  return (
    <g stroke={INK} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" fill={fur}>
      <ellipse cx="-6" cy="-3" rx="5" ry="4" /><ellipse cx="6" cy="-3" rx="5" ry="4" />
      <ellipse cx="0" cy="-14" rx="11" ry="12" />
      <ellipse cx={-side * 10} cy="-16" rx="3.5" ry="7" transform={`rotate(${side * 20} ${-side * 10} -16)`} />
      <circle cx="-9" cy="-43" r="4.5" /><circle cx="9" cy="-43" r="4.5" />
      <circle cx="0" cy="-33" r="12" />
      <ellipse cx="0" cy="-29" rx="6" ry="4.5" fill={muzzle} strokeWidth=".8" />
      {happy ? <path d="M-7.5-34q2.5-3 5 0M2.5-34q2.5-3 5 0" fill="none" /> : <g fill={INK} stroke="none"><circle cx="-5" cy="-35" r="1.5" /><circle cx="5" cy="-35" r="1.5" /></g>}
      <ellipse cx="0" cy="-31" rx="2.2" ry="1.5" fill={INK} stroke="none" />
      <path d="M-2.5-27.500q2.500 2 5 0" fill="none" strokeWidth=".9" />
      <g fill="#F48FB1" opacity=".6" stroke="none"><ellipse cx="-8" cy="-29" rx="2.4" ry="1.6" /><ellipse cx="8" cy="-29" rx="2.4" ry="1.6" /></g>
      {/* scarf */}
      <path d="M-10-24q10 5 20 0l1 5q-11 6-22 0Z" fill={seat ? "#AFD8FF" : "#FF9DB8"} />
      <path d={arm} fill="none" strokeWidth="7.6" />
      <path d={arm} fill="none" stroke={fur} strokeWidth="5" />
    </g>
  );
}

const Heart = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 8C-8 3-11-2-9-6-7-10-2-9 0-5 2-9 7-10 9-6 11-2 8 3 0 8Z" fill="#F48FB1" stroke={INK} strokeWidth={1.4 / s} strokeLinejoin="round" />
);

/** A wave rising out of the sea under a bear at x; `left` = ms until it hits. */
function Wave({ x, left }: { x: number; left: number }) {
  const coming = Math.min(1, Math.max(0, 1 - left / 3000)), over = left <= 0;
  const h = over ? 62 : 16 + coming * 30;
  return (
    <g transform={`translate(${x} ${over ? DECK + 8 : DECK + 40 - coming * 28})`}>
      <path d={`M-30 12C-22 10-18 ${-h} 2 ${-h}C16 ${-h} 19 ${16 - h} 9 ${16 - h}C13 ${8 - h} 2 ${6 - h} 1 ${18 - h}C3 -6 16 4 30 12Z`}
        fill="#4FB3E8" fillOpacity={over ? 0.82 : 0.95} stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <g fill="#fff"><circle cx="13" cy={4 - h} r="2.4" /><circle cx="17" cy={12 - h} r="1.6" /><circle cx="-14" cy={-h * 0.6} r="2" /></g>
    </g>
  );
}

export default function BridgeScene({ planks, walkers, glass = null, meet = 0, shatter = 0, stars, hooks, label, ref }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gone = glass ?? 0;
  // the bears walk from their shore to the middle, and grow as the two meet
  const size = 1.1 + meet * 0.9;
  const xOf = (seat: Seat, at: number) => {
    const home = seat ? 324 : 36, end = seat ? MID + 19 : MID - 19;
    const x = home + (end - home) * at;
    return x + ((seat ? MID + 24 : MID - 24) - x) * meet;
  };
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" width="360" height="240" style={{ display: "block", width: "100%", height: "auto" }} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#241B4E" /><stop offset=".6" stopColor="#55448F" /><stop offset="1" stopColor="#B48FD0" /></linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3D5CA8" /><stop offset="1" stopColor="#1F2B66" /></linearGradient>
      </defs>
      <rect width="360" height="240" fill={`url(#${id}s)`} />
      <g transform="scale(3.6 1.5)"><Dots /></g>
      <Moon x={326} y={30} r={16} />
      {/* the figures the two hung in stage 1 */}
      {stars?.map((f, i) => {
        const [x, y, s] = [[146, 0, 68], [24, 22, 80], [244, 50, 68]][i];
        return <g key={i} transform={`translate(${x} ${y}) scale(${s / 100})`}><Figure stars={f.stars} lines={f.lines} size={1100 / s} /></g>;
      })}
      <path d="M0 182h360v58H0Z" fill={`url(#${id}w)`} />
      <path d="M84 196q9-6 18 0t18 0M214 204q9-6 18 0t18 0M120 222q9-6 18 0t18 0t18 0M250 230q9-6 18 0t18 0M24 228q9-6 18 0" fill="none" stroke="#9DB9F0" strokeWidth="1.8" strokeLinecap="round" opacity=".7" />
      <path d="M166 186h28M170 212h20M174 232h12" stroke="#FFF2C6" strokeWidth="2.4" strokeLinecap="round" opacity=".35" />
      {/* the two cities on their shores */}
      {([0, 1] as const).map((seat) => (
        <g key={seat}>
          <g transform={`translate(${seat ? 278 : -28} ${DECK - 40}) scale(1.1 2)`}><Skyline seat={seat} /></g>
          <path d={seat ? `M${360 - SHORE} ${DECK}H360V240H${360 - SHORE + 14}Z` : `M0 ${DECK}H${SHORE}L${SHORE - 14} 240H0Z`} fill="#2E2552" stroke={INK} strokeWidth="1.5" />
        </g>
      ))}
      {/* pillars, then the planks: faint until laid, crooked ones hang askew */}
      <path d={`M${SHORE + 40} ${DECK + 6}v30M${MID} ${DECK + 6}v34M${360 - SHORE - 40} ${DECK + 6}v30`} stroke="#2E2552" strokeWidth="5" />
      {Array.from({ length: PLANKS }, (_, i) => {
        const plank = planks[i];
        return (
          <g key={i} {...(hooks && plank && { "data-pair": i, "data-straight": plank.straight })}>
            {[SHORE + i * STEP, 360 - SHORE - (i + 1) * STEP].map((x, side) => !plank ? (
              <rect key={side} x={x + 1.5} y={DECK} width={STEP - 3} height="7" rx="2" fill="#fff" fillOpacity=".08" stroke="#fff" strokeOpacity=".55" strokeWidth="1" strokeDasharray="3 2.5" />
            ) : plank.straight ? (
              <g key={side}><rect x={x + 0.5} y={DECK} width={STEP - 1} height="8" rx="2" fill="#F2C27E" stroke={INK} strokeWidth="1.4" /><path d={`M${x + 4} ${DECK + 2.5}h${STEP - 8}`} stroke="#FFF2C6" strokeWidth="1.4" strokeLinecap="round" /></g>
            ) : (
              <g key={side} transform={`translate(0 ${(i + side) % 2 ? 3 : 5}) rotate(${(i + side) % 2 ? 19 : -19} ${x + STEP / 2} ${DECK + 4})`}>
                <rect x={x + 1} y={DECK} width={STEP - 2} height="8" rx="2" fill="#9C6B45" stroke={INK} strokeWidth="1.4" />
                <path d={`M${x + 5} ${DECK}v-5`} stroke="#D7D2E2" strokeWidth="2" strokeLinecap="round" />
              </g>
            ))}
          </g>
        );
      })}
      {([0, 1] as const).map((seat) => {
        const w = walkers?.[seat] ?? { at: 0 }, x = xOf(seat, w.at);
        const bob = w.walking ? Math.abs(Math.sin(w.at * 260)) * 3 : 0;
        const tilt = meet * (seat ? -4 : 4) + (w.splash ? (seat ? 16 : -16) : 0);
        return (
          <g key={seat} {...(hooks && walkers && { "data-walker": w.me ? "me" : "other", "data-at": w.at.toFixed(4), "data-hits": w.hits ?? 0 })}>
            <g transform={`translate(${x} ${DECK + 1 - bob}) rotate(${tilt}) scale(${size})`}><Bear seat={seat} happy={meet > 0.7} reach={meet} /></g>
            {w.me && glass === null && meet === 0 && <path d={`M${x - 7} ${DECK - 68 - bob}h14l-7 9Z`} fill="#FFD23F" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />}
            {w.wave != null && <Wave x={x} left={w.wave} />}
            {w.splash && (
              <g fill="#BFE6FF" stroke="#fff" strokeWidth="1">
                {[[-24, -30], [-16, -52], [4, -62], [20, -46], [26, -22], [-28, -12], [14, -32]].map(([dx, dy]) => <path key={dx} transform={`translate(${x + dx} ${DECK + dy})`} d="M0-7C3-2 5 0 5 3a5 5 0 0 1-10 0c0-3 2-5 5-10Z" />)}
              </g>
            )}
          </g>
        );
      })}
      {/* the glass between the two phones */}
      {glass !== null && (
        <g {...(hooks && { "data-glass": +gone.toFixed(3) })}>
          {gone < 1 && (
            <g strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${MID - 9} -4h18v${DECK + 12}h-18Z`} fill="#DCEBFF" fillOpacity=".42" stroke="#fff" strokeWidth="2.2" />
              <path d={`M${MID - 4} 12v40M${MID - 4} 62v8M${MID + 4} 128v22`} stroke="#fff" strokeWidth="2.4" opacity=".8" />
              {/* cracks spread from the middle of the pane, further and further, as the hug goes on */}
              {["M180 116l-20-13 4-14-24-11", "M180 116l23-8 3-20 26-7", "M180 116l-26 14-3 18-25 9", "M180 116l20 21 23 4 7 22", "M180 116l-5-33 14-22-8-31 5-30", "M180 116l5 34-13 20 8 26", "M160 103l-30 5-16-13-32 6M203 108l30 9 14-18 34 3", "M154 130l-34-6-17 16-36-4M203 137l28-6 20 16 33-5", "M156 89l7-28-18-20 4-30M206 88l-9-27 17-18-5-31", "M126 108l-10-32-28-12M233 117l12-36 30-10", "M131 148l-8 34-30 14M230 141l9 36 33 16"]
                .map((d, i) => gone > (i + 0.3) / 11.5 && <g key={i} fill="none"><path d={d} stroke={INK} strokeWidth="3.4" opacity=".55" /><path d={d} stroke="#fff" strokeWidth="1.7" /></g>)}
            </g>
          )}
          {shatter > 0 && shatter < 1 && (
            <g fill="#DCEBFF" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" opacity={1 - shatter * shatter}>
              {Array.from({ length: 24 }, (_, i) => {
                const a = i * 2.4, far = 10 + shatter * (60 + (i % 5) * 24);
                return <path key={i} d={`M0-${7 + (i % 3) * 3}L${5 + (i % 4) * 2} 4-${4 + (i % 2) * 3} 6Z`} transform={`translate(${MID + Math.cos(a) * far} ${112 + Math.sin(a) * far + shatter * shatter * 50}) rotate(${a * 60 + shatter * 260})`} />;
              })}
            </g>
          )}
        </g>
      )}
      {meet > 0.5 && (
        <g opacity={Math.min(1, (meet - 0.5) * 2)}>
          {/* with the couple's own figures in the sky, the hearts stay small and close to the heads */}
          {stars ? <><Heart x={MID} y={79} s={0.5} /><Heart x={MID - 59} y={92} s={0.9} /><Heart x={MID + 51} y={90} s={0.65} /></>
            : <><Heart x={MID} y={64} s={1.8} /><Heart x={MID - 58} y={88} s={0.9} /><Heart x={MID + 60} y={80} s={1.1} /><Heart x={MID - 28} y={46} s={0.6} /><Heart x={MID + 30} y={40} s={0.7} /></>}
        </g>
      )}
    </svg>
  );
}
