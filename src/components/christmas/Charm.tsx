"use client";
import { useId, type ReactNode } from "react";
export const star = "M0 -21 6 -7 21 -6 10 4 13 19 0 11 -13 19 -10 4 -21 -6 -6 -7Z";

/** Mix two #rrggbb colours. */
function mix(a: string, b: string, t: number) {
  const at = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, "0")).join("");
}
const turns = (n: number, draw: (deg: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw((360 / n) * i));

/** One ornament in a 48 × 48 box around 0,0. `kind` is its place in `ornaments`; gifts store it, so drawings are never renumbered. */
export default function Charm({ kind, color }: { kind: number; color: string }) {
  const id = useId();
  const used: string[] = [];
  /** Paint that rounds a shape: a highlight at the top left, a deeper tone of the same colour at the bottom. */
  const p = (hex: string) => {
    if (!used.includes(hex)) used.push(hex);
    return `url(#${id}${hex.slice(1)})`;
  };
  const main = p(color);
  const line = { fill: "none", strokeWidth: 3 } as const;
  const eyes = (x: number, y: number) => <path stroke="#362339" strokeWidth="4" d={`M${-x} ${y}h.1M${x} ${y}h.1`} />;
  return (
    <g fill={main} stroke="#ffefd2" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {kind === 0 && (
        <>
          <path d="M-4 -17v-5h8v5" fill={p("#edc366")} />
          <circle r="18" />
          <path d="M-17 0q4 -7 8 0t9 0 9 0 8 0" fill="none" />
          <circle cx="-7" cy="-9" r="3" fill={p("#ffffff")} stroke="none" />
        </>
      )}
      {kind === 1 && <path d="M0 18C-37 -5 -13 -27 0 -12C13 -27 37 -5 0 18Z" />}
      {kind === 2 && <path d={star} />}
      {kind === 3 && (
        <>
          <rect x="-17" y="-11" width="34" height="28" rx="3" />
          <path
            d="M0 17V-11C-18 -11 -11 -25 0 -11C11 -25 18 -11 0 -11M-17 -3H17"
            fill="none"
            strokeWidth="4"
          />
        </>
      )}
      {kind === 4 && (
        <>
          <path d="M0 -3L15 16L6 14L4 20L0 3L-5 20L-8 14L-16 16Z" />
          <path d="M0 -4Q-22 -26 -20 0Q-18 10 0 1Q18 10 20 0Q22 -26 0 -4Z" />
          <circle cy="-2" r="5" />
        </>
      )}
      {kind === 5 && (
        <>
          <circle cy="14" r="5" fill={p("#ffc554")} />
          <path d="M-18 13Q-12 6 -12 -4A12 12 0 0 1 12 -4Q12 6 18 13Z" />
          <path d="M-14 7H14" />
        </>
      )}
      {kind === 6 &&
        Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${60 * i})`}
            d="M0 0V-20M-6 -15L0 -9L6 -15"
            fill="none"
            stroke={color}
            strokeWidth="4"
          />
        ))}
      {kind === 7 && (
        <>
          <path d="M-6 -14H14V7Q14 18 3 18H-12A7 7 0 0 1 -12 4H-6Z" />
          <rect x="-9" y="-19" width="26" height="8" rx="3" fill={p("#fffff0")} />
        </>
      )}
      {kind === 8 && (
        <g transform="rotate(24)" fill="none" strokeWidth="9">
          <path d="M0 18V-10a8 8 0 1 1 16 0" />
          <path d="M0 18V-10a8 8 0 1 1 16 0" stroke={color} strokeDasharray="4 10" strokeLinecap="butt" />
        </g>
      )}
      {kind === 9 && (
        <>
          <path d="M-6 -6A9 9 0 1 1 6 -6H15Q23 0 8 4L13 14Q10 23 0 11Q-10 23 -13 14L-8 4Q-23 0 -15 -6Z" />
          <path d="M-3 -13h.1M3 -13h.1" stroke="#402131" strokeWidth="3" />
          <path d="M-3 -10Q0 -7 3 -10M0 0v1M0 5v1" fill="none" />
        </>
      )}
      {kind === 10 && <path d="M6 -19A20 20 0 1 0 18 11Q-9 11 6 -19Z" />}
      {kind === 11 && (
        <>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} transform={`rotate(${a})`} cy="-10" rx="6" ry="10" />
          ))}
          <circle r="6" fill={p("#ffcb53")} />
        </>
      )}
      {kind === 12 && (
        <>
          <path d="M-18 11Q-9 -24 6 -16L19 1L6 -3L14 11Z" />
          <rect x="-20" y="9" width="37" height="9" rx="4" fill={p("#ffffff")} />
          <circle cx="18" cy="1" r="5" fill={p("#ffffff")} />
        </>
      )}
      {kind === 13 && (
        <>
          <g fill={p("#ffffff")}>
            <circle cy="9" r="12" />
            <circle cy="-7" r="10" />
          </g>
          <rect x="-12" y="0" width="24" height="6" rx="3" />
          <path d="M-4 -8h.2M4 -8h.2M0 10v.1M0 15v.1" stroke="#37283b" strokeWidth="3" />
          <path d="M0 -5L6 -4" stroke="orange" strokeWidth="3" />
        </>
      )}
      {kind === 14 && (
        <>
          <path d="M0 -21L12 -5H8L17 6H11L21 16H-21L-11 6H-17L-8 -5H-12Z" />
          <path d="M0 17v4" stroke="#bc7248" strokeWidth="6" />
          <path d="M-6 -4L5 0M-11 5L9 11" stroke="#ffdd68" strokeDasharray="1 5" strokeWidth="4" />
        </>
      )}
      {kind === 15 && (
        <>
          <circle r="15" fill="none" stroke={color} strokeWidth="10" strokeDasharray="2 4" />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} transform={`rotate(${a})`} cy="-15" r="3" fill={p("#ff5064")} />
          ))}
          <path d="M-10 10L10 20V10L-10 20Z" fill={p("#ff5064")} />
        </>
      )}
      {kind === 16 && (
        <>
          <path d="M-16 -3L0 -16L16 -3V17H-16Z" />
          <path d="M-19 -1L0 -19L19 -1" fill="none" strokeWidth="5" />
          <path d="M-10 16V3H-2V16M4 3H11V10H4Z" fill={p("#ffe16f")} />
        </>
      )}
      {kind === 17 && (
        <>
          <rect x="-10" y="-4" width="20" height="22" rx="3" />
          <path d="M0 -21Q-14 -4 0 -5Q12 -5 0 -21" fill={p("#ffc13b")} />
          <path d="M-9 1Q-6 9 -2 2T9 2" fill="none" strokeWidth="4" />
        </>
      )}
      {kind === 18 && (
        <g transform="rotate(-25)">
          <path d="M-8 0L-20 -10V10ZM8 0L20 -10V10Z" />
          <circle r="12" />
          <path d="M-6 -9Q-6 0 6 9M0 -11L9 5" fill="none" strokeWidth="3" />
        </g>
      )}
      {kind === 19 && (
        <>
          <path d="M-4 -21Q-2 -3 13 1Q-2 4 -4 21Q-7 4 -20 1Q-7 -3 -4 -21Z" />
          <path d="M14 -18v10M9 -13h10M13 11v6M10 14h6" stroke={color} strokeWidth="3" />
        </>
      )}
      {kind === 20 && (
        <>
          <path d="M-12 13V-8A12 12 0 0 1 12 -8V0Q24 -10 19 3L10 13Z" />
          <rect x="-14" y="12" width="26" height="7" rx="3" fill={p("#ffffff")} />
          <path d="M0 -9V4M-6 -3H6" />
        </>
      )}
      {kind === 21 && (
        <>
          <path d="M9 -3Q26 -7 18 7L9 10" fill="none" strokeWidth="5" />
          <path d="M-17 -6H12V10Q10 21 -3 18Q-17 19 -17 10Z" />
          <ellipse cx="-2" cy="-6" rx="14" ry="4" fill={p("#84482d")} />
          <path d="M-7 -12q-4 -4 0 -8M3 -12q-4 -4 0 -8" fill="none" />
        </>
      )}
      {kind === 22 && (
        <>
          <rect x="-20" y="-14" width="40" height="28" rx="4" />
          <path d="M-19 -11L0 3L19 -11" fill="none" />
          <circle r="5" fill={p("#df3a50")} />
        </>
      )}
      {kind === 23 && (
        <>
          <path d="M0 5Q-18 4 -20 -12Q-5 -16 0 5Q0 -14 19 -18Q20 1 0 5Z" />
          {[-7, 0, 7].map((x) => (
            <circle key={x} cx={x} cy={x ? 6 : 13} r="6" fill={p("#f34657")} />
          ))}
        </>
      )}
      {kind >= 24 && kind <= 28 && (
        <>
          {[-1, 1].map((sign) => (
            <g key={sign} transform={`scale(${sign} 1)`}>
              {kind === 24 && <path d="M8 -5L13 -20M11 -12L20 -16" stroke="#db9d52" strokeWidth="4" />}
              {kind === 25 && <circle cx="13" cy="-9" r="7" />}
              {kind === 26 && <ellipse cx="8" cy="-10" rx="5" ry="12" />}
              {kind === 28 && <path d="M4 -6L15 -17L17 1Z" />}
            </g>
          ))}
          <ellipse cy="4" rx="17" ry="15" />
          {kind === 27 && <ellipse cy="7" rx="13" ry="11" fill={p("#ffffff")} />}
          <path stroke="#362339" strokeWidth="4" d="M-7 2h.1M7 2h.1" />
          <ellipse
            cy="9"
            rx="4"
            ry="3"
            stroke="none"
            fill={p(kind === 24 ? "#eb2341" : kind === 27 ? "#ffa500" : "#613540")}
          />
          <path d="M-13 7h3M10 7h3" stroke="#fe98aa" strokeWidth="3" />
        </>
      )}
      {kind === 29 && (
        <>
          <path d="M0 -20Q-26 -1 0 20Q26 -1 0 -20Z" />
          {[-6, 1, 8].map((y) => (
            <path key={y} transform={`translate(0 ${y})`} d="M-10 0L-5 4L0 0L5 4L10 0" fill="none" />
          ))}
        </>
      )}
      {kind === 30 && (
        <>
          <path d="M-20 -6H8Q15 -6 15 5T8 16H-20Q-14 5 -20 -6Z" />
          <ellipse cx="9" cy="5" rx="8" ry="11" fill={p("#f6dcae")} />
          <path d="M9 -1a4 6 0 1 1 -3 8" {...line} stroke="#b9814d" strokeWidth="2" />
          <path d="M-14 -6Q-12 -12 -6 -10T4 -7" fill={p("#ffffff")} />
          <circle cx="-7" cy="-13" r="4" fill={p("#e94c59")} />
        </>
      )}
      {kind === 31 && (
        <>
          <path d="M-14 2H14L9 19H-9Z" fill={p("#f2c58c")} />
          <path d="M-5 3L-3 18M5 3L3 18" {...line} strokeWidth="2" />
          <path d="M-17 3Q-21 -6 -11 -8Q-10 -17 0 -17T11 -8Q21 -6 17 3Z" />
          <circle cy="-18" r="5" fill={p("#e94c59")} />
        </>
      )}
      {kind === 32 && (
        <>
          <circle r="19" fill={p("#e6ad68")} />
          <path d="M-17 -2Q-16 -17 0 -17T17 -2Q14 6 9 2T0 5T-10 3T-17 -2Z" />
          <circle r="6" fill={p("#25364f")} />
          <path d="M-10 -8l3 2M6 -11l3 -1M11 -4l1 3M-3 -12l2 -1" stroke="#fff6cf" strokeWidth="3" />
        </>
      )}
      {kind === 33 && (
        <>
          <path d="M0 -10Q-14 -18 -18 -3Q-18 14 -5 18Q0 16 5 18Q18 14 18 -3Q14 -18 0 -10Z" />
          <path d="M0 -10Q0 -17 4 -21" {...line} stroke="#8a5a3c" />
          <path d="M3 -15Q12 -22 16 -15Q9 -10 3 -15Z" fill={p("#58b77d")} />
        </>
      )}
      {kind === 34 && (
        <>
          <path d="M0 6V22" stroke="#fff6e4" strokeWidth="5" />
          <circle cy="-5" r="16" />
          <path d="M0 -5Q4 -10 7 -5T0 4T-11 -5T0 -17T14 -10" {...line} />
        </>
      )}
      {kind === 35 && (
        <>
          <path d="M0 20Q-20 6 -16 -7Q-11 -15 0 -11Q11 -15 16 -7Q20 6 0 20Z" />
          <path d="M0 -11L-13 -14L-6 -18L0 -22L6 -18L13 -14Z" fill={p("#58b77d")} />
          <path d="M-8 -3v.1M0 0v.1M8 -3v.1M-5 6v.1M5 6v.1M0 12v.1" stroke="#fff0a8" strokeWidth="3" />
        </>
      )}
      {kind === 36 && (
        <>
          <path d="M-17 -2Q-18 -15 0 -15T17 -2Z" />
          <rect x="-16" y="-3" width="32" height="7" rx="3" fill={p("#fff6e4")} />
          <path d="M-17 4H17Q18 16 0 16T-17 4Z" />
        </>
      )}
      {kind === 37 && (
        <>
          <path d="M-10 2L0 22L10 2Z" fill={p("#e3a866")} />
          <path d="M-5 5L4 14M5 5L-3 13" {...line} strokeWidth="1.5" />
          <circle cx="-7" cy="-3" r="9" fill={p("#fff3df")} />
          <circle cx="7" cy="-3" r="9" />
          <circle cy="-12" r="9" fill={p("#8a5a44")} />
        </>
      )}
      {kind === 38 && (
        <>
          <path d="M-8 8Q-6 -10 8 -18Q10 -4 10 6" {...line} stroke="#4d9d63" />
          <path d="M8 -18Q18 -22 21 -12Q12 -9 8 -18Z" fill={p("#58b77d")} />
          <circle cx="-9" cy="10" r="9" />
          <circle cx="10" cy="9" r="9" />
        </>
      )}
      {kind === 39 && (
        <>
          <path d="M5 -10L10 -22" stroke={color} strokeWidth="5" />
          <path d="M-13 -9H13L9 17Q0 21 -9 17Z" fill={p("#e2b48a")} />
          <path d="M-15 -10Q0 -17 15 -10Z" />
          <path d="M-6 13v.1M0 15v.1M6 13v.1M-3 8v.1M4 8v.1" stroke="#4a2c26" strokeWidth="5" />
          <path d="M-8 -1L-6 5" stroke="#fff8ea" />
        </>
      )}
      {kind === 40 && (
        <>
          <rect x="-9" y="-2" width="18" height="16" rx="2" />
          <path d="M-7 14H-1V21H-7ZM1 14H7V21H1Z" fill={p("#2f3b57")} />
          <circle cy="-6" r="8" fill={p("#ffdcbc")} />
          <path d="M-8 -9V-21Q0 -24 8 -21V-9Z" fill={p("#2f3b57")} />
          <path d="M-8 -11H8M-6 0L6 11M6 0L-6 11" stroke="#ffd15c" strokeWidth="2.5" />
          <path d="M-3 -5h.1M3 -5h.1" stroke="#362339" strokeWidth="2.5" />
        </>
      )}
      {kind === 41 && (
        <>
          <path d="M-20 -3H4V-15H18V11H-20Z" />
          <rect x="7" y="-11" width="8" height="8" rx="1" fill={p("#ffe9a8")} />
          <path d="M-16 -3V-13H-9V-3Z" fill={p("#3f4d6e")} />
          <circle cx="-12" cy="13" r="6" fill={p("#ffcc63")} />
          <circle cx="11" cy="13" r="6" fill={p("#ffcc63")} />
        </>
      )}
      {kind === 42 && (
        <>
          <path d="M-19 13Q0 24 19 13" {...line} strokeWidth="5" stroke="#d99a55" />
          <path d="M-14 13L-9 2Q-14 -5 -11 -9L4 -7Q5 -19 13 -20L21 -12L17 -8L12 -9Q14 2 8 6L12 13H7L3 6H-4L-9 13Z" />
          <path d="M-7 -8H3V-1H-7Z" fill={p("#ffcc63")} />
          <path d="M12 -15h.1" stroke="#362339" />
        </>
      )}
      {kind === 43 && (
        <>
          <path d="M-17 -5V10Q0 21 17 10V-5Z" />
          <path d="M-17 -4L-9 14L0 1L9 14L17 -4" {...line} stroke="#ffd15c" strokeWidth="2.5" />
          <ellipse cy="-6" rx="17" ry="7" fill={p("#fff6e4")} />
          <path d="M-20 -20L-4 -8M20 -20L4 -8" stroke="#d99a55" strokeWidth="4" />
        </>
      )}
      {kind === 44 && (
        <>
          <path d="M0 9Q-5 15 1 22" {...line} strokeWidth="2" />
          <path d="M-3 12L0 7L3 12Z" />
          <ellipse cy="-6" rx="14" ry="16" />
          <path d="M-7 -13Q-5 -17 -1 -17" stroke="#ffffff" strokeWidth="3" fill="none" />
        </>
      )}
      {kind === 45 && (
        <g transform="rotate(28)">
          <path d="M-7 13Q0 26 7 13Z" fill={p("#ffb23e")} />
          <path d="M-9 4L-17 14L-7 13ZM9 4L17 14L7 13Z" />
          <path d="M-9 14Q-14 -10 0 -23Q14 -10 9 14Z" fill={p("#fff6ee")} />
          <path d="M-7 -12Q-4 -19 0 -23Q4 -19 7 -12Z" />
          <circle cy="-3" r="5" fill={p("#86d1f2")} />
        </g>
      )}
      {kind === 46 && (
        <>
          <path d="M0 -14V-21" />
          <circle cy="-21" r="3" fill={p("#ffcc63")} />
          <rect x="-15" y="-15" width="30" height="19" rx="5" />
          <rect x="-11" y="5" width="22" height="13" rx="3" />
          <path d="M-15 8L-19 13M15 8L19 13" />
          <path d="M-6 -7h.1M6 -7h.1" stroke="#362339" strokeWidth="5" />
          <path d="M-4 -1H4M-5 11h.1M0 11h.1M5 11h.1" />
        </>
      )}
      {kind === 47 && (
        <>
          <path d="M-9 13V-15L15 -20V8" {...line} strokeWidth="5" stroke={color} />
          <path d="M-9 -9L15 -14" stroke={color} strokeWidth="4" />
          <ellipse cx="-14" cy="14" rx="7" ry="5" />
          <ellipse cx="10" cy="9" rx="7" ry="5" />
        </>
      )}
      {kind === 48 && (
        <>
          <circle cy="-4" r="17" fill={p("#a9dcf4")} />
          <path d="M-15 4Q0 -2 15 4Q9 13 0 13T-15 4Z" fill={p("#ffffff")} />
          <path d="M0 -15L7 -5H4L9 4H-9L-4 -5H-7Z" fill={p("#2f9e6e")} strokeWidth="1.5" />
          <path d="M-13 11H13L16 20H-16Z" />
        </>
      )}
      {kind === 49 && (
        <>
          <path d="M-21 6Q-21 17 -10 17H16Q21 17 20 12M-10 6V17M9 6V17" {...line} stroke="#ffcc63" />
          <path d="M-17 -7Q-9 -6 -7 1H11Q17 -3 16 -14Q22 -4 18 7H-15Q-21 3 -17 -7Z" />
          <rect x="-4" y="-14" width="13" height="14" rx="2" fill={p("#6fcfa8")} />
          <path d="M2.5 -14V0" />
        </>
      )}
      {kind >= 50 && kind <= 59 && kind !== 57 && kind !== 58 && (
        <>
          {kind === 53 && turns(9, (a) => <circle key={a} transform={`rotate(${a})`} cy="-14" r="7" fill={p("#fffaf2")} />)}
          {kind === 55 && <path d="M-3 -9L3 -26L8 -10Z" fill={p("#ffd15c")} />}
          {[-1, 1].map((sign) => (
            <g key={sign} transform={`scale(${sign} 1)`}>
              {kind === 50 && <path d="M10 -9Q22 -12 20 6Q15 9 12 0Z" fill={p("#9c6238")} />}
              {(kind === 51 || kind === 55) && <path d="M3 -7L15 -20L18 2Z" />}
              {kind === 52 && <path d="M2 -9L15 -19L16 -4Z" />}
              {kind === 53 && <ellipse cx="17" cy="-2" rx="7" ry="4" transform="rotate(24 17 -2)" />}
              {kind === 54 && <ellipse cx="16" cy="-1" rx="8" ry="12" />}
              {(kind === 56 || kind === 59) && <circle cx="13" cy="-10" r="6" fill={kind === 59 ? p("#3b3547") : main} />}
            </g>
          ))}
          <ellipse cy="4" rx={kind === 53 ? 12 : 17} ry={kind === 53 ? 11 : 15} fill={kind === 59 || kind === 56 ? p("#fffaf4") : main} />
          {kind === 51 && <path d="M-16 6Q-7 5 0 13Q7 5 16 6Q12 19 0 19T-16 6Z" fill={p("#fffaf2")} stroke="none" />}
          {kind === 52 && [-7, 7].map((x) => <circle key={x} cx={x} cy="1" r="7" fill={p("#fffaf2")} />)}
          {kind === 59 && [-7, 7].map((x) => <ellipse key={x} cx={x} cy="2" rx="5" ry="6" fill={p("#3b3547")} stroke="none" />)}
          {kind === 59 ? <path stroke="#ffffff" strokeWidth="3" d="M-6.5 2h.1M6.5 2h.1" /> : eyes(kind === 53 ? 5 : 7, 2)}
          {kind === 54 ? (
            <path d="M0 6Q-1 17 6 18Q11 18 10 14" {...line} strokeWidth="6" stroke={mix(color, "#000000", 0.12)} />
          ) : kind === 52 ? (
            <path d="M-3 6H3L0 12Z" fill={p("#ffa33d")} strokeWidth="1" />
          ) : (
            <ellipse cy={kind === 53 ? 7 : 9} rx="4" ry="3" stroke="none" fill={p("#613540")} />
          )}
          {kind === 55 && <path d="M-15 -8Q-20 4 -15 16M-11 -11Q-5 -15 0 -10" {...line} strokeWidth="5" stroke="#ffa6d0" />}
          {kind !== 52 && kind !== 53 && <path d="M-13 8h2M11 8h2" stroke="#fe98aa" strokeWidth="3" />}
        </>
      )}
      {kind === 57 && (
        <>
          <path d="M-20 2L-12 -2L-13 6Z" />
          <path d="M-14 3Q-13 -14 3 -14Q15 -14 15 -3Q15 14 0 14Q-9 14 -14 3Z" />
          <path d="M1 12Q13 9 13 -2Q4 -3 1 12Z" fill={p("#fff3e2")} stroke="none" />
          <path d="M-9 2Q-3 -5 3 2Q-1 10 -9 2Z" />
          <path d="M14 -6L22 -3L14 0Z" fill={p("#ffa33d")} />
          <path d="M8 -7h.1" stroke="#362339" strokeWidth="4" />
          <path d="M-2 14V19M4 14V19" stroke="#e08b35" />
        </>
      )}
      {kind === 58 && (
        <>
          {[-1, 1].map((sign) => (
            <g key={sign} transform={`scale(${sign} 1)`}>
              <path d="M2 -2Q8 -21 19 -16Q23 -4 3 3Z" />
              <path d="M2 3Q17 2 16 11Q9 20 2 6Z" />
              <circle cx="13" cy="-9" r="3" fill={p("#fff6dc")} stroke="none" />
            </g>
          ))}
          <path d="M0 -8V12" stroke="#5b3a4a" strokeWidth="5" />
          <path d="M0 -9Q-3 -17 -7 -18M0 -9Q3 -17 7 -18" {...line} strokeWidth="2" />
        </>
      )}
      {kind === 60 && (
        <>
          {[-1, 1].map((sign) => (
            <path key={sign} transform={`scale(${sign} 1)`} d="M4 0Q12 -14 22 -9Q23 6 6 8Z" fill={p("#ffffff")} />
          ))}
          <path d="M0 -4Q6 0 13 19Q0 24 -13 19Q-6 0 0 -4Z" />
          <circle cy="-8" r="8" fill={p("#ffdcbc")} />
          <path d="M-8 -8Q-8 -17 0 -17T8 -8Q2 -10 0 -13Q-3 -9 -8 -8Z" fill={p("#a8683f")} />
          <ellipse cy="-21" rx="7" ry="2.5" fill="none" stroke="#ffd15c" />
          <path d="M-3 -6h.1M3 -6h.1" stroke="#362339" strokeWidth="2.5" />
        </>
      )}
      {kind === 61 && (
        <>
          <path d="M-18 13L-21 -9L-10 1L0 -16L10 1L21 -9L18 13Z" />
          <rect x="-18" y="10" width="36" height="8" rx="3" />
          {[-21, 0, 21].map((x) => (
            <circle key={x} cx={x} cy={x ? -10 : -17} r="3" fill={p("#ff7f9d")} strokeWidth="1" />
          ))}
          <path d="M-9 14h.1M0 14h.1M9 14h.1" stroke="#7fd8ff" strokeWidth="4" />
        </>
      )}
      {kind === 62 && (
        <>
          <circle cy="7" r="12" fill="none" stroke="#fff3d0" strokeWidth="7" />
          <circle cy="7" r="12" fill="none" stroke="#f0b840" strokeWidth="4" />
          <path d="M-8 -17H8L13 -11L0 1L-13 -11Z" />
          <path d="M-13 -11H13M-4 -11L0 0L4 -11L0 -17Z" {...line} strokeWidth="1.5" />
        </>
      )}
      {kind === 63 && (
        <g transform="rotate(35)">
          <path d="M0 -4V20M0 18H8M0 11H6" stroke="#fff3d0" strokeWidth="8" />
          <path d="M0 -4V20M0 18H8M0 11H6" stroke={color} strokeWidth="5" />
          <path d="M0 0C-22 -8 -9 -27 0 -17C9 -27 22 -8 0 0Z" />
          <path d="M0 -6Q-7 -10 -3 -13L0 -11L3 -13Q7 -10 0 -6Z" fill={p("#fff6e4")} stroke="none" />
        </g>
      )}
      {kind === 64 && (
        <>
          <path d="M-7 -11L-4 -17H5L8 -11Z" />
          <rect x="-20" y="-12" width="40" height="27" rx="5" />
          <circle cy="2" r="10" fill={p("#fff3df")} />
          <circle cy="2" r="6" fill={p("#3b4a6e")} strokeWidth="1" />
          <path d="M14 -6h.1" stroke="#ffd15c" strokeWidth="4" />
          <path d="M-2 0h.1" stroke="white" />
        </>
      )}
      {kind === 65 && (
        <g transform="rotate(-14)">
          <path d="M-3 -2L-9 -17L-3 -18L9 -3ZM-3 5L-8 18L-2 18L9 4Z" />
          <path d="M-20 -10L-15 -11L-10 -2H12Q21 -1 21 2T12 6H-12Q-18 4 -20 -10Z" fill={p("#fffaf2")} />
          <path d="M-5 1h.1M1 1h.1M7 1h.1" stroke="#5fb2e0" strokeWidth="4" />
        </g>
      )}
      {kind === 66 && (
        <>
          <path d="M-13 12A9 9 0 0 1 -14 -5A12 12 0 0 1 7 -11A10 10 0 0 1 15 12Z" />
          {eyes(5, 2)}
          <path d="M-2 5Q0 8 2 5" {...line} stroke="#362339" strokeWidth="2" />
          <path d="M-11 5h2M9 5h2" stroke="#fe98aa" />
        </>
      )}
      {kind === 67 && (
        <>
          {["#fff0d5", "#f26d7d", "#ffb84d", "#ffe27a", "#7ed6a5", "#7bbcf0"].map((hue, i) => (
            <path key={hue} d={`M${-18 + (i ? i - 1 : 0) * 3 + (i ? 0 : -1)} 10A${18 - (i ? i - 1 : 0) * 3 + (i ? 0 : 1)} ${18 - (i ? i - 1 : 0) * 3 + (i ? 0 : 1)} 0 0 1 ${18 - (i ? i - 1 : 0) * 3 + (i ? 0 : 1)} 10`} fill="none" stroke={hue} strokeWidth={i ? 3.4 : 5} strokeLinecap="butt" />
          ))}
          {[-14, 14].map((x) => (
            <g key={x} fill={main}>
              <circle cx={x - 4} cy="12" r="5" />
              <circle cx={x + 4} cy="12" r="5" />
              <circle cx={x} cy="9" r="6" />
            </g>
          ))}
        </>
      )}
      {kind === 68 && (
        <>
          <path d="M-22 18Q-12 -4 3 -11L10 3Q-4 6 -22 18Z" fill={p("#fff3c4")} />
          <path d="M-16 13Q-7 1 2 -3M-9 12Q-3 6 5 3" stroke={color} />
          <g transform="translate(8 -6) scale(.66) rotate(14)">
            <path d={star} strokeWidth="3" />
          </g>
        </>
      )}
      {kind === 69 && (
        <>
          <path d="M0 6V22M0 16Q9 8 14 13Q9 20 0 18" {...line} stroke="#4d9d63" strokeWidth="4" />
          {turns(5, (a) => (
            <circle key={a} transform={`rotate(${a} 0 -5)`} cy="-13" r="8" />
          ))}
          <circle cy="-5" r="9" />
          <path d="M0 -5Q4 -8 5 -3T-3 1T-6 -7T3 -12" {...line} strokeWidth="2" />
        </>
      )}
      <defs>
        {used.map((hex) => (
          <radialGradient key={hex} id={id + hex.slice(1)} cx=".32" cy=".22" r=".9">
            <stop stopColor={mix(hex, "#ffffff", 0.82)} />
            <stop offset=".26" stopColor={mix(hex, "#ffffff", 0.22)} />
            <stop offset=".62" stopColor={hex} />
            <stop offset="1" stopColor={mix(hex, "#46183c", 0.34)} />
          </radialGradient>
        ))}
      </defs>
    </g>
  );
}
