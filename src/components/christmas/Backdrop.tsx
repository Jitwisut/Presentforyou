import { useId } from "react";
import css from "./tree.module.css";

type Props = { view: number; shade: string };
const dots = (n: number, tall: number, r = 1) =>
  Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 139) % 360} cy={(i * i * 17 + i * 23) % tall} r={i % 4 === 0 ? r * 2 : r} fill="white" opacity=".7" />);
const Moon = ({ x = 0, y = 0 }) => <path transform={`translate(${x} ${y})`} d="M46 37a24 24 0 1 0 30 30A28 28 0 0 1 46 37" fill="#ffe9b9" />;
/** The two snow drifts the tree has always stood on. */
const Snow = ({ far = "#b6d6ec", near = "#f3faff", shadow = "#d9e6ee" }) => (
  <>
    <path d="M0 349Q72 328 183 361T360 342V410H0" fill={far} />
    <path d="M0 367Q107 385 222 355T360 365V410H0" fill={near} />
    <ellipse cx="180" cy="384" rx="116" ry="11" fill={shadow} />
  </>
);
const Fir = ({ x, y, s, fill, snow }: { x: number; y: number; s: number; fill: string; snow?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -100L20 -66H11L30 -34H17L40 0H-40L-17 -34H-30L-11 -66H-20Z" fill={fill} />
    {snow && <path d="M0 -100L20 -66Q8 -72 0 -66Q-9 -72 -20 -66ZM-30 -34Q-14 -46 0 -36Q14 -46 30 -34L18 -54H-18ZM-40 0Q-20 -15 0 -3Q20 -15 40 0L25 -22H-25Z" fill={snow} opacity=".85" />}
  </g>
);
const House = ({ x, y, w, wall, roof, lit = "#ffd884" }: { x: number; y: number; w: number; wall: string; roof: string; lit?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${w / 50})`}>
    <path d="M12 -58h9v-16h-9Z" fill={wall} />
    <path d="M-22 0V-34H22V0Z" fill={wall} />
    <path d="M-29 -31L0 -60L29 -31Q14 -36 0 -31Q-14 -36 -29 -31Z" fill={roof} />
    <path d="M-29 -31L0 -60L29 -31L22 -31Q10 -46 0 -48Q-10 -46 -22 -31Z" fill="#f6fbff" />
    <path d="M-15 -24h11v11h-11ZM5 -24h11v24H5Z" fill={lit} />
    <path d="M-9.5 -24v11M-15 -18.5h11" stroke={wall} strokeWidth="1.5" />
  </g>
);

/** What is behind the tree, drawn flat so it costs nothing to turn the tree in front of it. */
export default function Backdrop({ view, shade }: Props) {
  const id = useId();
  if (view === 1)
    return (
      <>
        <Moon x={236} y={-8} />
        {dots(60, 260)}
        <path d="M0 316Q60 268 130 300T262 284T360 300V410H0" fill="#8fb6d6" opacity=".75" />
        <House x={34} y={322} w={42} wall="#7d5568" roof="#c96a6a" />
        <House x={82} y={312} w={34} wall="#5d6f97" roof="#8b6fae" />
        <House x={286} y={312} w={38} wall="#94694f" roof="#c9825a" />
        <House x={332} y={326} w={46} wall="#58718f" roof="#6b8fc0" />
        <Fir x={8} y={330} s={0.42} fill="#2d6a63" snow="#e8f5ff" />
        <Fir x={306} y={334} s={0.32} fill="#2d6a63" snow="#e8f5ff" />
        <path d="M0 256Q90 288 180 262T360 256" fill="none" stroke="#ffffff55" />
        {[18, 52, 88, 270, 306, 342].map((x, i) => <circle key={x} cx={x} cy={i < 3 ? 262 + i * 6 : 270 - (i - 3) * 4} r="3" fill={["#ffd35e", "#ff8fa8", "#8fe0ff"][i % 3]} />)}
        <Snow />
      </>
    );
  if (view === 2)
    return (
      <>
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
            <stop stopColor="#5dffc0" stopOpacity=".62" />
            <stop offset=".5" stopColor="#59b9ff" stopOpacity=".3" />
            <stop offset="1" stopColor="#c58bff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {dots(80, 330)}
        <path d="M-10 190Q60 130 120 176T236 150T370 172V20Q300 60 236 14T110 40T-10 30Z" fill={`url(#${id})`} />
        <path d="M-10 262Q80 208 150 238T290 210T370 232V96Q290 130 220 92T80 120T-10 104Z" fill={`url(#${id})`} opacity=".8" />
        <path d="M0 332L52 268L84 300L128 252L176 312L226 262L266 304L312 256L360 318V410H0Z" fill="#4d6f9c" />
        <path d="M52 268L68 284L56 290L46 284L36 288ZM128 252L146 275L132 281L120 274L108 276ZM226 262L242 279L228 286L216 279L208 283ZM312 256L330 278L316 284L304 276L294 280Z" fill="#eef8ff" />
        <Snow />
      </>
    );
  if (view === 3)
    return (
      <>
        <Moon />
        {dots(60, 240)}
        {[[-6, 330, 1.2], [44, 326, 0.95], [92, 322, 0.75], [262, 322, 0.8], [310, 326, 1.05], [360, 332, 1.25]].map(([x, y, s], i) => <Fir key={i} x={x} y={y} s={s} fill={shade} snow="#dcefff" />)}
        {[[20, 346, 0.62], [338, 346, 0.7]].map(([x, y, s], i) => <Fir key={i} x={x} y={y} s={s} fill="#1f5c56" snow="#f2f9ff" />)}
        <Snow />
      </>
    );
  if (view === 4)
    return (
      <>
        {dots(40, 170)}
        <circle cx="292" cy="58" r="24" fill="#fff2cc" />
        {[[0, 190, 44], [40, 232, 36], [72, 168, 34], [104, 220, 40], [222, 214, 38], [256, 160, 36], [288, 226, 34], [318, 184, 46]].map(([x, y, w], i) => (
          <g key={x}>
            <path d={`M${x} 360V${y}h${w}V360Z`} fill={i % 2 ? "#2f4270" : "#3b5186"} />
            {Array.from({ length: 24 }, (_, k) => (k * 7 + i * 5) % 3 !== 0 && y + 12 + Math.floor(k / 3) * 18 < 336 && <rect key={k} x={x + 6 + (k % 3) * (w / 3.4)} y={y + 10 + Math.floor(k / 3) * 18} width="6" height="8" rx="1" fill={(k + i) % 4 ? "#ffd884" : "#9fe0ff"} />)}
          </g>
        ))}
        <path d="M89 168V140M274 160V130" stroke="#5b76b5" strokeWidth="3" />
        <circle cx="89" cy="139" r="3" fill="#ff7088" />
        <circle cx="274" cy="129" r="3" fill="#ff7088" />
        <Snow />
      </>
    );
  if (view === 5)
    return (
      <>
        <rect width="360" height="410" fill="#8a4a44" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 40} 0V350`} stroke="#7b3f3c" strokeWidth="14" />)}
        <rect x="236" y="40" width="96" height="118" rx="10" fill="#f6e3c8" />
        <rect x="244" y="48" width="80" height="102" rx="5" fill="#27466f" />
        {[[258, 70], [300, 64], [282, 96], [262, 122], [310, 118]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="2.4" fill="#fff" />)}
        <path d="M244 138Q284 124 324 140V150H244Z" fill="#eef7ff" />
        <path d="M284 48V150M244 99H324" stroke="#f6e3c8" strokeWidth="5" />
        <path d="M228 30H340V46Q330 60 322 46T304 46T284 46T264 46T246 46T228 46Z" fill="#d95462" />
        <path d="M0 196H112V214H0Z" fill="#f3dcc0" />
        <path d="M6 214H106V356H6Z" fill="#b9705c" />
        {Array.from({ length: 7 }, (_, r) => <path key={r} d={`M6 ${232 + r * 18}H106`} stroke="#a55f4e" strokeWidth="2.4" />)}
        <path d="M20 356V276Q56 240 92 276V356Z" fill="#3a2028" />
        <path d="M56 288Q82 324 68 350H42Q30 322 56 288Z" fill="#ff8a34" />
        <path d="M56 312Q70 334 64 350H48Q42 332 56 312Z" fill="#ffd45c" />
        {[18, 50, 82].map((x, i) => <path key={x} d={`M${x} 214h15v22q0 7 -7 7h-14q-5 0 -5 -5t5 -5h6Z`} fill={["#e94c59", "#4fa77c", "#ffbf47"][i]} stroke="#fff4e2" strokeWidth="2" />)}
        <path d="M0 352H360V410H0Z" fill="#a5684a" />
        <path d="M0 366H360M0 384H360" stroke="#93583d" strokeWidth="2" />
        <ellipse cx="180" cy="386" rx="150" ry="18" fill="#f3e3d0" />
        <ellipse cx="180" cy="386" rx="132" ry="13" fill="#e8d0b8" />
      </>
    );
  if (view === 6)
    return (
      <>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#5b4b9c" />
            <stop offset=".45" stopColor="#f08a86" />
            <stop offset=".72" stopColor="#ffd49a" />
          </linearGradient>
        </defs>
        <rect width="360" height="410" fill={`url(#${id})`} />
        <circle cx="282" cy="252" r="34" fill="#fff1bd" />
        <path d="M22 292Q30 226 52 226T78 292ZM88 292Q94 254 106 254T124 292ZM322 292Q328 240 342 240T372 292Z" fill="#7d6a9e" />
        <path d="M0 290H360V356H0Z" fill="#4fa3b5" />
        <path d="M250 302H316M262 314H304M20 306H70M100 320H140M330 330H356" stroke="#ffe9c0" strokeWidth="3" strokeLinecap="round" />
        <path d="M0 344Q90 330 190 346T360 338V410H0Z" fill="#ffe6bd" />
        <path d="M18 358Q22 250 58 172" fill="none" stroke="#8a5a48" strokeWidth="9" />
        {[-150, -110, -60, -20, 20, 200].map((a) => <path key={a} transform={`translate(58 172) rotate(${a})`} d="M0 0Q34 -22 66 6Q34 -4 0 0Z" fill="#2f7f63" />)}
        <circle cx="56" cy="180" r="6" fill="#e94c59" />
        <circle cx="66" cy="178" r="6" fill="#ffd35e" />
        <ellipse cx="180" cy="384" rx="116" ry="11" fill="#ecc999" />
        <path d="M44 376l4 8 9 1 -7 6 2 9 -8 -4 -8 4 2 -9 -7 -6 9 -1Z" fill="#f58f6c" />
      </>
    );
  if (view === 7)
    return (
      <>
        {dots(50, 230)}
        <circle cx="64" cy="66" r="25" fill="#ffd1e4" />
        <path d="M64 66m0 -19a19 19 0 1 1 -19 19a14 14 0 1 1 14 14a9 9 0 1 1 9 -9" fill="none" stroke="#ff8fb8" strokeWidth="5" strokeLinecap="round" />
        <path d="M0 316Q60 250 124 300T244 288T360 288V410H0Z" fill="#f7a8c8" />
        {[[30, 236, "#8fd9ff"], [92, 262, "#ffd76a"], [276, 256, "#a5e8b8"], [332, 226, "#c9a8ff"]].map(([x, y, hue]) => (
          <g key={x}>
            <path d={`M${x} ${y}V340`} stroke="#fff6ee" strokeWidth="6" />
            <circle cx={x} cy={y} r="21" fill={hue as string} />
            <path d={`M${x} ${y}q5 -5 8 1t-9 8 -12 -9 14 -14 16 13`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        ))}
        {[[62, 318], [306, 312]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`} fill="none" strokeWidth="9" strokeLinecap="round">
            <path d="M-7 26V-10a10 10 0 0 1 20 0" stroke="#fff" />
            <path d="M-7 26V-10a10 10 0 0 1 20 0" stroke="#ef4f68" strokeDasharray="6 11" strokeLinecap="butt" />
          </g>
        ))}
        <Snow far="#ffd7e6" near="#fff6fa" shadow="#f7dbe7" />
      </>
    );
  return (
    <>
      <circle cx="180" cy="205" r="157" fill="#a5ecde" opacity=".055" />
      <Moon />
      {dots(72, 390)}
      <Snow />
    </>
  );
}

const FLAKES: Record<number, string[]> = {
  1: ["#ffffff"], 2: ["#ffd76a", "#fff0b8"], 3: ["#ff8fb0", "#ffc4d6"], 4: ["#ff6b81", "#ffd35e", "#7fd8ff", "#8ee0a8", "#c7a5ff"], 5: ["#fff6d0"],
};
/** Snow, gold dust, hearts or confetti drifting past. Two tiles slide by, so nothing is redrawn while they move. */
export function Weather({ kind }: { kind: number }) {
  const hues = FLAKES[kind];
  if (!hues) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {[0, 1].map((layer) => (
        <svg key={layer} viewBox="0 0 360 820" className={`${kind === 5 ? css.shoot : kind === 2 || kind === 3 ? css.rise : css.fall} ${layer ? css.slow : ""}`}>
          {[0, 410].map((down) =>
            Array.from({ length: kind === 5 ? 4 : 17 }, (_, i) => {
              const x = (i * 97 + layer * 53 + 21) % 352 + 4, y = ((i * i * 31 + i * 61 + layer * 37) % 390) + 10 + down, s = (layer ? 0.62 : 1) * (0.8 + (i % 3) * 0.25), hue = hues[i % hues.length], key = `${down}-${i}`;
              if (kind === 3) return <path key={key} transform={`translate(${x} ${y}) scale(${s * 0.42}) rotate(${(i % 5) * 9 - 18})`} d="M0 18C-37 -5 -13 -27 0 -12C13 -27 37 -5 0 18Z" fill={hue} opacity=".85" />;
              if (kind === 4) return <rect key={key} transform={`translate(${x} ${y}) rotate(${i * 47})`} x={-3 * s} y={-5 * s} width={6 * s} height={10 * s} rx="1.5" fill={hue} />;
              if (kind === 5) return <path key={key} d={`M${x} ${y}l${-34 * s} ${26 * s}`} stroke={hue} strokeWidth={2.4 * s} strokeLinecap="round" opacity=".85" />;
              if (kind === 2) return <path key={key} transform={`translate(${x} ${y}) scale(${s * 0.5})`} d="M0 -9Q1.5 -1.5 9 0Q1.5 1.5 0 9Q-1.5 1.5 -9 0Q-1.5 -1.5 0 -9Z" fill={hue} />;
              return <circle key={key} cx={x} cy={y} r={2.6 * s} fill={hue} opacity=".9" />;
            }),
          )}
        </svg>
      ))}
    </div>
  );
}
