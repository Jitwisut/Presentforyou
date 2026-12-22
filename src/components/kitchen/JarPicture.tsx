import { JAR_COLORS, jarName, type Jar } from "@/lib/kitchen";

const INK = "#3B2F4A";
const line = { fill: "none", stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const BODY = [
  <path key="b" d="M36 46c-16 6-24 18-24 34 0 20 16 32 38 32s38-12 38-32c0-16-8-28-24-34Z" />,
  <path key="b" d="M34 42c-6 3-8 8-8 14v46c0 7 4 10 11 10h26c7 0 11-3 11-10V56c0-6-2-11-8-14Z" />,
  <path key="b" d="M24 46h52c7 0 10 4 10 10v46c0 7-4 10-10 10H24c-7 0-10-4-10-10V56c0-6 3-10 10-10Z" />,
];

const FACE = [
  <g key="smile"><circle cx="39" cy="78" r="3.4" fill={INK} /><circle cx="61" cy="78" r="3.4" fill={INK} /><path d="M42 86c4 6 12 6 16 0" {...line} /></g>,
  <g key="sleep"><path d="M34 78c2 4 8 4 10 0M56 78c2 4 8 4 10 0" {...line} /><path d="M47 89h6" {...line} /></g>,
  <g key="shock"><circle cx="38" cy="76" r="5" fill="#fff" stroke={INK} strokeWidth="2.6" /><circle cx="62" cy="76" r="5" fill="#fff" stroke={INK} strokeWidth="2.6" /><circle cx="38" cy="76" r="1.8" fill={INK} /><circle cx="62" cy="76" r="1.8" fill={INK} /><ellipse cx="50" cy="91" rx="4.5" ry="6" fill={INK} /></g>,
  <g key="sulk"><path d="M33 71l10 4M67 71l-10 4" {...line} /><circle cx="39" cy="80" r="3" fill={INK} /><circle cx="61" cy="80" r="3" fill={INK} /><path d="M43 92c4-5 10-5 14 0" {...line} /></g>,
  <g key="wink"><circle cx="39" cy="78" r="3.4" fill={INK} /><path d="M56 79c3-4 7-4 10 0" {...line} /><path d="M43 86c3 5 11 5 14 0" {...line} /><path d="M50 90c0 7 6 6 6 1" fill="#F48FB1" stroke={INK} strokeWidth="2" /></g>,
];

const LID = [
  <g key="bow"><path d="M50 18C38 6 30 8 31 18s9 10 19 0c10 10 18 10 19 0S62 6 50 18Z" fill="#F48FB1" /><circle cx="50" cy="18" r="4.5" fill="#fff" /></g>,
  <path key="heart" d="M50 31C32 20 34 5 43 5c4 0 6 3 7 6 1-3 3-6 7-6 9 0 11 15-7 26Z" fill="#E5484D" />,
  <path key="star" d="M50 2l5.5 10 11.5 2-8 8.5 1.5 11.5L50 29l-10.5 5L41 22.5 33 14l11.5-2Z" fill="#FFC93C" />,
  <g key="leaf"><path d="M50 30C50 14 60 6 74 6c0 15-9 24-24 24Z" fill="#7FC8A9" /><path d="M50 30C50 18 42 12 30 12c0 12 8 18 20 18Z" fill="#A5D6B0" /></g>,
];

/** The ornament on its own: the same four pictures mark the height on the cream bowl. */
export function LidPicture({ lid, className }: { lid: number; className?: string }) {
  return <svg viewBox="26 0 52 38" className={className} aria-hidden stroke={INK} strokeWidth="2.6" strokeLinejoin="round">{LID[lid]}</svg>;
}

/** One ingredient jar. The caller decides whether it is read out: the tray needs it, a label next to it does not. */
export default function JarPicture({ jar, className, hidden }: { jar: Jar; className?: string; hidden?: boolean }) {
  const { hex, deep } = JAR_COLORS[jar.color];
  return (
    <svg viewBox="0 0 100 118" className={className} {...(hidden ? { "aria-hidden": true } : { role: "img", "aria-label": jarName(jar) })}>
      <g fill={hex} stroke={INK} strokeWidth="3" strokeLinejoin="round">{BODY[jar.shape]}</g>
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <rect x="31" y="30" width="38" height="14" rx="5" fill={deep} strokeWidth="3" />
        {LID[jar.lid]}
      </g>
      {FACE[jar.face]}
      <g fill={deep} opacity=".45"><ellipse cx="33" cy="87" rx="4" ry="2.6" /><ellipse cx="67" cy="87" rx="4" ry="2.6" /></g>
    </svg>
  );
}
