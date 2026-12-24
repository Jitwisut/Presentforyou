import type { ComponentProps, ReactNode } from "react";
import { TEXT, wordOf, type Photo as Day } from "@/lib/windows";
import { INK } from "./SkyWindow";

/* One square picture, 200 by 200. Every fact has its own corner so nothing asked about ever covers anything else:
   wire on top, weather in the top corners, clock left, ride right, thief and sleeper along the bottom. */

const ink = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const line = { fill: "none", ...ink } as const;
const eye = (x: number, y: number, r = 1.6) => <circle cx={x} cy={y} r={r} fill={INK} stroke="none" />;

/* ---------------------------------------------------------------- weather and place */

const SKIES = ["#AEE0FF", "#97A9C4", "#D5DEEF", "#C4E6DE"];
const DROPS = [[8, 6], [28, 14], [20, 34], [6, 98], [48, 50], [66, 62], [88, 48], [106, 66], [128, 52], [146, 64], [152, 44], [172, 40], [188, 56], [164, 68], [194, 30], [44, 78], [160, 110], [194, 76], [146, 96], [46, 104], [120, 46], [30, 108], [180, 74], [8, 30], [56, 4], [134, 6]];
const FLAKES = [[10, 10], [30, 22], [6, 40], [50, 56], [74, 62], [96, 50], [118, 66], [140, 54], [156, 16], [178, 34], [192, 8], [166, 62], [190, 56], [46, 84], [150, 82], [8, 100], [42, 110], [60, 6], [126, 8], [186, 76], [34, 46], [168, 46], [152, 104]];

/** Behind the bench, so it can never hide anything that is asked about. */
const WEATHER: ReactNode[] = [
  <g key="sun">
    <circle cx="176" cy="21" r="12" fill="#FFD23F" {...ink} />
    <path d="M176 2v4M176 36v4M157 21h4M191 21h4M163 8l3 3M186 31l3 3M189 8l-3 3M166 31l-3 3" fill="none" stroke="#F2A900" strokeWidth="2.6" strokeLinecap="round" />
  </g>,
  <g key="rain">
    <path d="M160 27c-9 0-9-13 0-13 1-11 17-11 19-3 11-5 20 4 14 10 3 3 0 6-5 6Z" fill="#6E7C9C" {...ink} />
    <path fill="none" stroke="#2F6FD0" strokeWidth="2" strokeLinecap="round" d={DROPS.map(([x, y]) => `M${x} ${y}l-3 9`).join("")} />
  </g>,
  <g key="snow" fill="#fff" stroke="#6F8FC4" strokeWidth=".9">
    {FLAKES.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2.6 : 3.6} />)}
  </g>,
  <g key="wind">
    <path fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" d="M4 47h28c10 0 10-13 1-11M94 66h44c11 0 11 14 1 13M150 26h24c10 0 10-14 1-12M2 20h24M160 50h32" />
    <g fill="#F08A3C" {...ink} strokeWidth="1.1">
      {[[14, 36, -30], [52, 72, 25], [170, 46, -10], [150, 60, 40], [192, 36, -45], [176, 72, 15], [40, 8, 50]].map(([x, y, a], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${a})`} d="M-6 0Q0-6 6 0 0 6-6 0ZM6 0l3 1" />)}
    </g>
  </g>,
];

/** Over the weather, so rain or leaves never cross it out. */
const SIGN = (
  <g>
    {/* the sign stands on the roof, clear of the bears' heads */}
    <path d="M76 58v4M140 58v4" {...line} />
    <rect x="62" y="43" width="92" height="20" rx="4" fill="#fff" {...ink} />
    <text x="115" y="58" textAnchor="middle" fontSize="14" fontWeight="700" fill={INK}>สถานี</text>
    {/* a little train on the sign */}
    <g {...ink} strokeWidth="1.1"><rect x="67" y="45.5" width="14" height="13" rx="3.5" fill="#4C7DD8" /><path d="M69.5 49h9" stroke="#fff" strokeWidth="2.4" /><path d="M70 58.5l-2 3M78 58.5l2 3" fill="none" />{eye(71, 54.5, 1.2)}{eye(77, 54.5, 1.2)}</g>
  </g>
);

const PLACES: { ground: string; back: ReactNode; front?: ReactNode }[] = [
  { // sea
    ground: "#F6DDA6",
    back: (
      <g>
        <path d="M0 92h200v44H0Z" fill="#3F9FD6" {...ink} />
        <path d="M6 100q6-5 12 0t12 0M150 98q6-5 12 0t12 0M168 116q6-5 12 0t12 0M8 122q6-5 12 0t12 0M92 100q6-5 12 0t12 0" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        {/* palm tree */}
        <path d="M44 136q-4-30 4-52l5 1q-6 24-2 51Z" fill="#B9824F" {...ink} />
        <path d="M50 84q-12-12-26-4 14 0 26 4Zm0 0q-4-18-20-18 12 6 20 18Zm0 0q6-18 22-16-14 4-22 16Zm0 0q16-8 26 6-14-6-26-6Z" fill="#4DAE6E" {...ink} />
      </g>
    ),
  },
  { // in front of the station
    ground: "#C9C3CF",
    front: SIGN,
    back: (
      <g>
        <path d="M32 136V74h136v62Z" fill="#F4C7A1" {...ink} />
        <path d="M24 75 40 58h120l16 17Z" fill="#B5524E" {...ink} />
        <g fill="#8FC3E8" {...ink}>{[40, 52, 138, 150].map((x) => <path key={x} d={`M${x} 110V92q5-8 10 0v18Z`} />)}</g>
        <path d="M0 136h200M0 130h32M168 130h32M4 128v10M16 128v10M180 128v10M192 128v10" {...line} />
      </g>
    ),
  },
  { // garden
    ground: "#9FD88B",
    back: (
      <g>
        <g fill="#B9824F" {...ink}><path d="M45 136V92h7v44ZM146 136V96h7v40Z" /></g>
        <g fill="#5DB86A" {...ink}>
          <path d="M30 94c-14-4-10-24 4-22 0-18 30-18 30 0 14-2 16 20 2 22-8 8-28 8-36 0Z" />
          <path d="M134 98c-12-4-8-22 4-20 2-16 26-16 26 0 14-2 14 18 2 20-8 8-24 8-32 0Z" />
        </g>
        <path d="M0 122h200M0 130h200" fill="none" stroke="#fff" strokeWidth="3.500" />
        <path d={Array.from({ length: 13 }, (_, i) => `M${4 + i * 16} 136v-18l4-4 4 4v18Z`).join("")} fill="#fff" {...ink} strokeWidth="1.1" />
        {[[6, 142], [66, 176], [96, 192], [194, 138], [80, 184]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-3" r="2.6" fill="#FF8FB1" transform={`rotate(${a})`} />)}<circle r="2" fill="#FFE066" /></g>
        ))}
      </g>
    ),
  },
  { // rooftop
    ground: "#D98E6C",
    back: (
      <g>
        {/* the city is far below and all around */}
        <path d="M0 136V96h18V82h20v26h14V76h22v32h12V90h24v20h14V70h22v30h12V88h20v18h22v30Z" fill="#8781B5" {...ink} />
        <g fill="#FFE9A0">{[[6, 102], [24, 90], [30, 100], [58, 84], [66, 94], [96, 98], [106, 98], [130, 78], [138, 90], [164, 96], [188, 114], [8, 114], [62, 106], [130, 106]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="5" />)}</g>
        <path d="M0 116h200v6H0Z" fill="#E8E2EC" {...ink} />
        <path d={Array.from({ length: 15 }, (_, i) => `M${3 + i * 14} 122v14`).join("")} {...line} strokeWidth="2.4" />
        <path d="M8 157h50M88 190h60M150 148h40M20 196h40" fill="none" stroke="#B66F52" strokeWidth="1.6" />
      </g>
    ),
  },
];

/* ---------------------------------------------------------------- clock and birds */

/** hour and minute hands, in degrees from twelve */
const HANDS = [[0, 0], [90, 0], [120, 0], [165, 180]];

function Clock({ time }: { time: number }) {
  const [hour, minute] = HANDS[time];
  return (
    <g>
      <path d="M19 80h6v62h-6Z" fill="#5F5477" {...ink} />
      <circle cx="22" cy="68" r="19" fill="#fff" stroke={INK} strokeWidth="3" />
      <g fontSize="6.5" fontWeight="700" textAnchor="middle" fill={INK}>
        <text x="22" y="56.500">12</text><text x="35.500" y="70.300">3</text><text x="22" y="84">6</text><text x="8.500" y="70.300">9</text>
      </g>
      {/* red and long counts minutes, dark and fat the hour */}
      <path d="M22 68V53" stroke="#E5484D" strokeWidth="2" strokeLinecap="round" transform={`rotate(${minute} 22 68)`} />
      <path d="M22 68v-8.5" stroke={INK} strokeWidth="4.2" strokeLinecap="round" transform={`rotate(${hour} 22 68)`} />
      <circle cx="22" cy="68" r="2.2" fill={INK} />
    </g>
  );
}

function Birds({ count }: { count: number }) {
  const gap = 19, start = 100 - ((count - 1) * gap) / 2;
  return (
    <g>
      <path d="M0 33Q100 41 200 33" {...line} strokeWidth="1.4" />
      {Array.from({ length: count }, (_, i) => {
        const x = start + i * gap, y = 33 + 4 * (1 - ((x - 100) / 100) ** 2);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M-2-2v2M2-2v2" {...line} strokeWidth="1" />
            <path d="M-6-9-10-13-9-6C-8-1 4 0 6-6 8-11 6-15 2-15-2-15-4-12-6-9Z" fill="#4A5A8A" {...ink} strokeWidth="1.2" />
            <path d="M6.5-12l4.5 1.5-4.5 2Z" fill="#FFB627" {...ink} strokeWidth=".8" />
            <circle cx="2.5" cy="-11" r="1.7" fill="#fff" />{eye(3, -11, 0.9)}
          </g>
        );
      })}
    </g>
  );
}

/* ---------------------------------------------------------------- the two bears */

/** A scarf's cloth; the four patterns differ in shape, not only in colour. */
function Pattern({ id, kind }: { id: string; kind: number }) {
  const [base, mark] = [["#FFE066", "#C2255C"], ["#FFFFFF", "#2F6FD0"], ["#A8E6BF", "#1E6B47"], ["#FFF2C6", "#E03131"]][kind];
  return (
    <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse">
      <rect width="9" height="9" fill={base} />
      {kind === 0 && <circle cx="4.5" cy="4.5" r="2.7" fill={mark} />}
      {kind === 1 && <path d="M0 0h4.5v9H0Z" fill={mark} />}
      {kind === 2 && <><path d="M0 0h3.5v9H0Z" fill={mark} opacity=".6" /><path d="M0 0h9v3.5H0Z" fill={mark} opacity=".6" /></>}
      {kind === 3 && <path d="M4.5 8.6 1 5C-.8 2.6 2.4 0 4.5 2.8 6.6 0 9.8 2.6 8 5Z" fill={mark} />}
    </pattern>
  );
}

function Scarf({ x, side, fill }: { x: number; side: -1 | 1; fill: string }) {
  return (
    <g fill={fill} {...ink}>
      {/* the hanging end falls on the outer side, where nothing else is */}
      <path d={`M${x + side * 3} 109h${side * 14}l${side * 2} 27h${-side * 14}Z`} />
      <path d={`M${x - 19} 102q19 8 38 0l1 13q-20 9-40 0Z`} />
    </g>
  );
}

function Bear({ x, fur, muzzle }: { x: number; fur: string; muzzle: string }) {
  return (
    <g fill={fur} {...ink}>
      <circle cx={x - 14} cy="76" r="7" /><circle cx={x + 14} cy="76" r="7" />
      <ellipse cx={x} cy="126" rx="19" ry="21" />
      <circle cx={x} cy="90" r="19" />
      <ellipse cx={x} cy="96" rx="9" ry="7" fill={muzzle} />
      {eye(x - 8, 88, 2)}{eye(x + 8, 88, 2)}
      <ellipse cx={x} cy="93" rx="3.2" ry="2.2" fill={INK} stroke="none" />
      <path d={`M${x} 95v2q-3 3-5 0m5 0q3 3 5 0`} fill="none" strokeWidth="1.2" />
      <g fill="#F48FB1" opacity=".55" stroke="none"><ellipse cx={x - 12} cy="95" rx="3.5" ry="2.3" /><ellipse cx={x + 12} cy="95" rx="3.5" ry="2.3" /></g>
      <ellipse cx={x - 12} cy="149" rx="8" ry="10" /><ellipse cx={x + 12} cy="149" rx="8" ry="10" />
      <g fill={muzzle} strokeWidth="1"><ellipse cx={x - 12} cy="151" rx="4" ry="5" /><ellipse cx={x + 12} cy="151" rx="4" ry="5" /></g>
    </g>
  );
}

/* ---------------------------------------------------------------- the things, each drawn around [0, 0] */

const SNACKS: ReactNode[] = [
  <g key="icecream">
    <path d="M-7 2 0 18 7 2Z" fill="#E8A95C" {...ink} />
    <path d="M-5 6 4 9M5 6-3 11" {...line} strokeWidth=".8" />
    <circle cx="-4" cy="-3" r="7" fill="#FF9DB8" {...ink} /><circle cx="5" cy="-3" r="7" fill="#A8E6CF" {...ink} /><circle cx="0" cy="-11" r="7" fill="#FFF2C6" {...ink} />
    <circle cx="1" cy="-19" r="2.6" fill="#E5484D" {...ink} strokeWidth="1" />
  </g>,
  <g key="ramen">
    <path d="M-6-9q-3-4 0-8M1-10q-3-4 0-8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M2-2 14-18M7-1 18-15" {...line} strokeWidth="2.2" />
    <ellipse cx="0" cy="0" rx="17" ry="6" fill="#FFD66B" {...ink} />
    <path d="M-12 0q3-4 6 0t6 0 6 0 6 0" fill="none" stroke="#C98A1B" strokeWidth="1.4" />
    <circle cx="-7" cy="-2" r="3.5" fill="#fff" {...ink} strokeWidth="1" /><circle cx="-7" cy="-2" r="1.5" fill="#FF9F1C" />
    <path d="M-17 0q0 16 17 16t17-16q-17 10-34 0Z" fill="#E5484D" {...ink} />
    <path d="M-11 9q11 5 22 0" fill="none" stroke="#fff" strokeWidth="1.6" />
  </g>,
  <g key="melon">
    <path d="M-18-6Q0 34 18-6Z" fill="#3E9B57" {...ink} />
    <path d="M-15-6Q0 27 15-6Z" fill="#F4F8D0" />
    <path d="M-12.5-6Q0 21.5 12.5-6Z" fill="#FF5C6C" />
    <path d="M-18-6h36" {...line} />
    <g fill={INK}>{[[-6, -1], [0, 4], [6, -1], [0, -3]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="1.2" ry="1.9" />)}</g>
  </g>,
  <g key="skewer">
    <path d="M-13 17 14-18" {...line} strokeWidth="2.6" />
    {[[-7, 9], [0, 0], [7, -9]].map(([x, y]) => (
      <g key={x}><circle cx={x} cy={y} r="6.6" fill="#C9773F" {...ink} /><path d={`M${x - 3} ${y - 2}q2-3 5-2`} fill="none" stroke="#F6C89A" strokeWidth="1.6" strokeLinecap="round" /></g>
    ))}
  </g>,
];

/** Things that can be left on the bench or held: umbrella, hat, camera, book. About 26 across. */
const ITEMS: ReactNode[] = [
  <g key="umbrella">
    <path d="M0-9V8q0 5-5 3" {...line} strokeWidth="2.4" />
    <path d="M-13 0C-13-19 13-19 13 0q-4.3-4-8.6 0-4.4-4-8.8 0-4.3-4-8.6 0Z" fill="#9B5DE5" {...ink} />
    <path d="M0-14v-3M-4-1.5C-5-8-2-13 0-14 2-13 5-8 4.4-1.5" {...line} strokeWidth="1.1" />
  </g>,
  <g key="hat">
    <path d="M-8 6C-9-12 9-12 8 6Z" fill="#F2C572" {...ink} />
    <ellipse cx="0" cy="7" rx="14" ry="4.6" fill="#F2C572" {...ink} />
    <path d="M-8.3 1q8.3 3.5 16.6 0v4.5q-8.3 3.5-16.6 0Z" fill="#D6336C" {...ink} strokeWidth="1.1" />
  </g>,
  <g key="camera">
    <path d="M-7-6-4-11h8l3 5Z" fill="#5F5477" {...ink} />
    <rect x="-13" y="-6" width="26" height="17" rx="3" fill="#5F5477" {...ink} />
    <circle cx="0" cy="2.5" r="6.5" fill="#fff" {...ink} /><circle cx="0" cy="2.5" r="3.4" fill="#6FB7F0" {...ink} strokeWidth="1" />
    <rect x="7" y="-3.5" width="4" height="3" fill="#FFD23F" />
  </g>,
  <g key="book">
    <path d="M-13-7q7-4 13 1 6-5 13-1V9q-7-3-13 2-6-5-13-2Z" fill="#2FA37A" {...ink} />
    <path d="M-10.5-8q6-3 10.5 1.5Q4.5-11 10.5-8V6Q4.5 4 0 8-4.5 4-10.5 6Z" fill="#fff" {...ink} strokeWidth="1.1" />
    <path d="M0-6.5V8M-8-3h5M-8 1h5M3-3h5M3 1h5" {...line} strokeWidth=".9" />
  </g>,
];

/* ---------------------------------------------------------------- animals */

/* All face left and fit about 44 by 34, standing on y = 0. */
const COATS = ["#A9A3B5", "#E8B478", "#FFE24D", "#C8622D"];

/** The head alone, centred on [0, 0], so a runner and a sleeper are plainly the same kind of animal. */
function Head({ kind, asleep }: { kind: number; asleep?: boolean }) {
  const fill = COATS[kind];
  return (
    <g fill={fill} {...ink}>
      {kind === 0 && <path d="M-9-3-10-17-1-10ZM2-10 10-17 9-3Z" />}
      {kind === 3 && <><ellipse cx="-4" cy="-11" rx="3.2" ry="5" /><ellipse cx="6" cy="-11" rx="3.2" ry="5" /><path d="M-4-16v-4M6-16v-4" fill="none" /></>}
      <circle r={kind === 2 ? 9 : 10.5} />
      {kind === 0 && <path d="M-4-9.5v4M0-10.5v5M4-9.5v4" fill="none" strokeWidth="1.2" />}
      {/* the dog's long ears hang down */}
      {kind === 1 && <path d="M2-9c10-3 13 8 8 15-6 1-7-8-8-15Z" fill="#7A4A2B" />}
      {kind === 1 && <><ellipse cx="-8" cy="3" rx="7" ry="5.5" fill="#FBEAD4" /><circle cx="-14" cy="1" r="2.4" fill={INK} /></>}
      {kind === 2 && <path d="M-7-1q-12-2-13 4 2 4 13 2Z" fill="#FF8A1F" />}
      {kind === 2 && <path d="M0-9q1-6 6-5" fill="none" />}
      {asleep ? <path d="M-6.5-2.5q2 2.2 4 0M2-2.5q2 2.2 4 0" fill="none" strokeWidth="1.2" /> : <>{eye(-4.5, -3, 1.9)}{kind !== 2 && eye(3.5, -3, 1.9)}</>}
      {(kind === 0 || kind === 3) && <path d="M-4 2h4l-2 2.5Z" fill="#F48FB1" strokeWidth=".8" />}
      {kind === 0 && <path d="M-7 3h-9M-7 5.5l-8 3M3 3h9M3 5.5l8 3" fill="none" strokeWidth=".9" />}
    </g>
  );
}

const Shoe = () => (
  <g transform="rotate(14)">
    <path d="M-12-6h8q1 5 8 5 8 1 8 7v2h-24Z" fill="#E5484D" {...ink} />
    <path d="M-12 5h24v3.5h-24Z" fill="#fff" {...ink} strokeWidth="1.1" />
    <path d="M-3-2l-3 3M1 0l-3 3" fill="none" stroke="#fff" strokeWidth="1.3" />
  </g>
);

function Runner({ kind }: { kind: number }) {
  const fill = COATS[kind];
  return (
    <g>
      <path d="M27-24h12M30-15h12M27-5h10" {...line} />
      {kind === 0 && <><path d="M13-17q14-2 11-19" fill="none" stroke={INK} strokeWidth="7.4" strokeLinecap="round" /><path d="M13-17q14-2 11-19" fill="none" stroke={fill} strokeWidth="4.4" strokeLinecap="round" /></>}
      {kind === 1 && <path d="M13-18q9-3 10-13 3 9-6 18Z" fill={fill} {...ink} />}
      {kind === 3 && <><path d="M11-11C36-6 42-32 30-42 18-52 0-42 8-32c6 6 15-1 9-6 10-2 13 18-6 18Z" fill="#E07B39" {...ink} /><path d="M17-16c14-1 19-17 9-22" fill="none" stroke="#FFD9B0" strokeWidth="2.6" strokeLinecap="round" /></>}
      {kind === 2 ? (
        <>
          <path d="M-2-9-8 0h7M7-9l5 9h7" fill="none" stroke="#FF8A1F" strokeWidth="3" strokeLinecap="round" />
          <path d="M-12-17C-12-4 14-4 18-16l6-9-10 2C4-27-8-26-12-17Z" fill={fill} {...ink} />
          <path d="M-2-18q4 10 15 2" {...line} />
        </>
      ) : (
        <>
          <path d="M-5-11-13 0M0-9l-2 9M8-9l5 9M13-12l11 8" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
          <path d="M-5-11-13 0M0-9l-2 9M8-9l5 9M13-12l11 8" fill="none" stroke={fill} strokeWidth="3.6" strokeLinecap="round" />
          <ellipse cx="4" cy="-15" rx="14" ry="9" fill={fill} {...ink} />
          {kind === 1 && <ellipse cx="7" cy="-18" rx="5" ry="4" fill="#7A4A2B" />}
          {kind === 0 && <path d="M2-23v6M8-23v6" {...line} strokeWidth="1.2" />}
        </>
      )}
      <g transform="translate(-10 -26)"><Head kind={kind} /></g>
      <g transform={kind === 2 ? "translate(-30 -18)" : "translate(-23 -18)"}><Shoe /></g>
    </g>
  );
}

function Sleeper({ kind }: { kind: number }) {
  const fill = COATS[kind];
  return (
    <g>
      {kind === 3 && <><path d="M6-2C34 6 38-28 24-36 10-43-4-30 6-23c7 4 13-4 7-7 10-1 12 20-6 19Z" fill="#E07B39" {...ink} /><path d="M14-6c13-2 16-18 8-24" fill="none" stroke="#FFD9B0" strokeWidth="2.6" strokeLinecap="round" /></>}
      {kind === 2 && <path d="M14-9l9-10-2 14Z" fill={fill} {...ink} />}
      <path d="M-18 0C-18-20 22-20 20 0Z" fill={fill} {...ink} />
      {kind === 0 && <><path d="M19-3q4 5-8 4h-18" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" /><path d="M19-3q4 5-8 4h-18" fill="none" stroke={fill} strokeWidth="3.6" strokeLinecap="round" /><path d="M2-15v5M8-14v5" {...line} strokeWidth="1.2" /></>}
      {kind === 1 && <ellipse cx="8" cy="-9" rx="6" ry="4.5" fill="#7A4A2B" />}
      {kind === 2 && <path d="M-1-10q5 9 15 1" {...line} />}
      <g transform="translate(-9 -10)"><Head kind={kind} asleep /></g>
      {/* an acorn to hold on to */}
      {kind === 3 && <g transform="translate(8 -6)" {...ink} strokeWidth="1.2"><path d="M-5 0q0 9 5 9t5-9Z" fill="#E8B478" /><path d="M-6.5 0q1-6 6.5-6t6.5 6Z" fill="#7A4A2B" /><path d="M0-6v-3" /></g>}
      {/* z z, edged in white so it shows against anything */}
      <path d="M3-28h7l-7 7h7M14-40h9l-9 9h9" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M3-28h7l-7 7h7M14-40h9l-9 9h9" {...line} />
    </g>
  );
}

/* ---------------------------------------------------------------- the ride home, standing at the right edge */

const RIDES: ReactNode[] = [
  <g key="bicycle" transform="translate(198 176) scale(.9 1.15) translate(-201 -176)">
    {[169, 190].map((x) => <g key={x}><circle cx={x} cy="166" r="9.5" fill="#fff" fillOpacity=".5" stroke={INK} strokeWidth="2.6" /><path d={`M${x - 9} 166h18M${x} 157v18`} {...line} strokeWidth=".7" /></g>)}
    <path d="M169 166 176 150h11l-8 16ZM176 150l3 16M187 150l3 16M187 150l-2-7h6M173 148h7" fill="none" stroke="#E5484D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    {eye(179, 166, 2.4)}
  </g>,
  <g key="scooter" transform="translate(197.5 176) scale(.93) translate(-199.5 -176)">
    <path d="M164 166q-1-17 16-16l4 9h5l-4-24h6l5 25q4 2 3 9-4-6-10-5t-7 6h-10q-2-7-8-4Z" fill="#3BB3A6" {...ink} />
    <path d="M165 146h18v5h-18Z" fill={INK} /><path d="M187 135l-6-3" {...line} strokeWidth="2.6" />
    <circle cx="195" cy="136" r="3" fill="#FFE066" {...ink} />
    {[169, 192].map((x) => <g key={x}><circle cx={x} cy="170" r="6.5" fill={INK} /><circle cx={x} cy="170" r="2.2" fill="#fff" /></g>)}
  </g>,
  <g key="boat">
    {/* long and low, both ends sweeping up to a point, so it is not taken for a bowl */}
    <path d="M159.5 142q5 11 13 11h14q8 0 13-11-1 17-9 23h-22q-8-6-9-23Z" fill="#C8622D" {...ink} />
    <path d="M163 156h33" {...line} strokeWidth="1" />
    {/* the two benches, seen over the side */}
    <path d="M169 149h7v4h-7ZM185 149h7v4h-7Z" fill="#F4D7A8" {...ink} strokeWidth="1.1" />
    {/* one oar over the side: a grip, a long shaft, a flat blade in the water */}
    <path d="M167 137 189 165" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M167 137 189 165" fill="none" stroke="#F4D7A8" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M186 164l5-4 7 9q0 5-5 6Z" fill="#F4D7A8" {...ink} />
    <path d="M158.5 165q5-4 10 0t10.500 0 10.500 0 10 0v8h-41Z" fill="#3F9FD6" {...ink} strokeWidth="1.2" />
  </g>,
  <g key="balloon">
    <path d="M170 135l3 17M190 135l-3 17M180 138v14" {...line} strokeWidth="1" />
    <path d="M180 84c-25 0-25 33-8 53h16c17-20 17-53-8-53Z" fill="#E5484D" {...ink} />
    <path d="M180 84c-13 6-12 36-4 53h8c8-17 9-47-4-53Z" fill="#FFD23F" {...ink} />
    <path d="M172 152h16v13h-16Z" fill="#B9824F" {...ink} />
    <path d="M172 156h16M177 152v13M183 152v13" {...line} strokeWidth=".8" />
    <path d="M188 165l8 9M172 165l-8 9" {...line} strokeWidth="1" />
  </g>,
];

/* ---------------------------------------------------------------- the photo */

/** The whole day in words, for someone who cannot see it. */
export function describe(p: Day) {
  return `${TEXT.photo}: อากาศ${wordOf(0, p.weather)} ${wordOf(1, p.place)} นาฬิกาบอก${wordOf(2, p.clock)} หมีขาวพันผ้าพันคอลาย${wordOf(3, p.scarf)} หมีสีน้ำตาลพันผ้าพันคอลาย${wordOf(3, p.brownScarf)} ` +
    `หมีสองตัวแบ่ง${wordOf(4, p.snack)}กัน นกบนสายไฟ${wordOf(5, p.birds)} ${wordOf(6, p.thief)}คาบรองเท้าวิ่งหนี ${wordOf(6, p.sleeper)}นอนหลับอยู่ ${wordOf(7, p.left)}ถูกลืมไว้บนม้านั่ง หมีสีน้ำตาลถือ${wordOf(7, p.held)} ${wordOf(8, p.ride)}จอดอยู่ข้าง ๆ`;
}

/** `hooks` marks the photo being asked about, for tests; pictures of a finished round go without. */
export default function Photo({ photo: p, hooks, className = "" }: { photo: Day; hooks?: boolean; className?: string }) {
  // a pattern is named by what it shows, so two photos on one page may share it
  const scarf = `scarf-${p.scarf}`, brown = `scarf-${p.brownScarf}`;
  const data = hooks && {
    "data-photo": "", "data-weather": p.weather, "data-place": p.place, "data-clock": p.clock, "data-scarf": p.scarf, "data-snack": p.snack, "data-birds": p.birds,
    "data-thief": p.thief, "data-left": p.left, "data-ride": p.ride, "data-sleeper": p.sleeper, "data-brown-scarf": p.brownScarf, "data-held": p.held,
  };
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={describe(p)} {...data} className={`block aspect-square w-full ${className}`}>
      <defs><Pattern id={scarf} kind={p.scarf} />{brown !== scarf && <Pattern id={brown} kind={p.brownScarf} />}</defs>
      <rect width="200" height="200" fill={SKIES[p.weather]} />
      <path d="M0 136h200v64H0Z" fill={PLACES[p.place].ground} {...ink} />
      {PLACES[p.place].back}
      {p.weather === 1 && <g fill="#8FC3E8" {...ink} strokeWidth="1"><ellipse cx="80" cy="186" rx="15" ry="4" /><ellipse cx="160" cy="190" rx="13" ry="3" /></g>}
      {p.weather === 2 && <path d="M0 136h200v6q-12 5-24 0t-30 2-34-1-36 2-40-2-36 1ZM62 200q4-13 22-10t30 10ZM176 200q4-11 24-9v9Z" fill="#fff" />}
      {WEATHER[p.weather]}
      {PLACES[p.place].front}
      <Birds count={p.birds + 3} />
      <Clock time={p.clock} />

      {/* bench back, the bears, then the seat in front of them */}
      <g fill="#C88A55" {...ink}><path d="M34 108h114v8H34ZM34 120h114v8H34Z" /><path d="M36 100h6v66h-6ZM140 100h6v66h-6Z" /></g>
      <Bear x={74} fur="#FFFFFF" muzzle="#FFE4D1" />
      <Bear x={116} fur="#B9784A" muzzle="#F1D2AE" />
      <path d="M28 138h30v9H28Z" fill="#DDA06A" {...ink} />
      <path d="M28 147h6v18h-6Z" fill="#C88A55" {...ink} />
      <Scarf x={74} side={-1} fill={`url(#${scarf})`} />
      <Scarf x={116} side={1} fill={`url(#${brown})`} />
      {/* the forgotten thing has the end of the bench to itself */}
      <g transform="translate(43 126.5)">{ITEMS[p.left]}</g>
      {/* paws from both sides around the snack */}
      <g transform="translate(95 129)">{SNACKS[p.snack]}</g>
      <ellipse cx="80" cy="136" rx="7" ry="5.5" fill="#fff" {...ink} />
      <ellipse cx="110" cy="136" rx="7" ry="5.5" fill="#B9784A" {...ink} />
      <g transform="translate(147 119)">{ITEMS[p.held]}</g>
      <ellipse cx="141" cy="131" rx="6.5" ry="5" fill="#B9784A" {...ink} />

      {RIDES[p.ride]}
      <g transform="translate(47 194)"><Runner kind={p.thief} /></g>
      <g transform="translate(128 195)"><Sleeper kind={p.sleeper} /></g>
    </svg>
  );
}

/** A photo in its white border, with the handwriting underneath. */
export function Polaroid({ photo, hooks, caption, className = "" }: { photo: Day; hooks?: boolean; caption?: ReactNode; className?: string }) {
  return (
    <div className={`rounded-md border-2 border-ink bg-white p-1.5 shadow-[3px_4px_0_var(--ink)] ${className}`}>
      <Photo photo={photo} hooks={hooks} className="rounded-sm border border-ink" />
      {caption && <p className="pt-1 text-center font-display text-sm font-bold leading-5">{caption}</p>}
    </div>
  );
}

/** Writing paper with a stamp in the corner. */
export function Paper({ children, stamp = true, ...props }: ComponentProps<"div"> & { stamp?: boolean }) {
  return (
    <div {...props} className={`relative rounded-lg border-2 border-ink bg-[#fffdf3] text-left shadow-[3px_4px_0_var(--ink)] ${props.className ?? ""}`}>
      {stamp && <svg viewBox="0 0 30 34" aria-hidden className="absolute right-2 top-1.5 h-9 w-8 rotate-6">
        <path d="M2 2h26v30H2Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeDasharray="2.6 1.8" />
        <path d="M6 6h18v22H6Z" fill="#DCEBFF" />
        <path d="M15 24C8 19 7 16 7.5 13.5 8.5 10 13 10 15 13.5 17 10 21.5 10 22.5 13.5 23 16 22 19 15 24Z" fill="#F48FB1" stroke={INK} strokeWidth="1.2" />
      </svg>}
      {children}
    </div>
  );
}
