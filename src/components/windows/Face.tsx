import type { ReactNode } from "react";
import type { Seat } from "@/lib/windows";
import { INK } from "./SkyWindow";

/** white bear for seat 0, brown bear for seat 1, as in the photo of stage 2 */
export const FUR = [{ fur: "#FFFFFF", muzzle: "#FFE4D1" }, { fur: "#B9784A", muzzle: "#F1D2AE" }] as const;

const line = { fill: "none", stroke: INK, strokeWidth: 2.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const dot = (x: number, y: number, r = 3) => <circle cx={x} cy={y} r={r} fill={INK} />;
const nose = <ellipse cx="32" cy="37.5" rx="4" ry="2.8" fill={INK} />;

/** Same order as FACES. Each one differs in the eyes AND the mouth, so it reads at a glance and can be acted out. */
const EXPRESSIONS: ReactNode[] = [
  // ยิ้มกว้าง
  <g key="grin">
    <path d="M16 29q5-7 10 0M38 29q5-7 10 0" {...line} />
    {nose}
    <path d="M18 42h28q-2 17-14 17T18 42Z" fill="#fff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M20 49h24" {...line} strokeWidth="1.6" />
  </g>,
  // แลบลิ้น
  <g key="tongue">
    {dot(21, 28, 3.6)}{dot(43, 28, 3.6)}
    {nose}
    <path d="M24 46v7q0 11 8 11t8-11v-7Z" fill="#FF6F91" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M32 46v11" {...line} strokeWidth="1.8" />
    <path d="M19 43q13 7 26 0" {...line} />
  </g>,
  // ขยิบตา
  <g key="wink">
    <circle cx="21" cy="27" r="6.5" fill="#fff" stroke={INK} strokeWidth="2.4" />{dot(22, 27, 3.2)}
    <path d="M49 21l-11 6 11 6" {...line} strokeWidth="3.4" />
    {nose}
    <path d="M22 47q11 10 23-4" {...line} strokeWidth="3.4" />
  </g>,
  // จุ๊บ
  <g key="kiss">
    <path d="M16 26q5 6 10 0M38 26q5 6 10 0" {...line} />
    {nose}
    <path d="M32 58c-10-6-11-14-5.5-14 3 0 4.5 1.5 5.5 3.500 1-2 2.5-3.500 5.5-3.500 5.500 0 4.500 8-5.5 14Z" fill="#E5484D" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M55 46c-7-4-8-10.500-4-10.500 2 0 3.200 1 4 2.500.8-1.500 2-2.500 4-2.500 4 0 3 6.500-4 10.500Z" fill="#F48FB1" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
  </g>,
  // แก้มป่อง: the cheeks themselves are part of the head below
  <g key="puff">
    {dot(22, 26)}{dot(42, 26)}
    <path d="M16 18l10 3M48 18l-10 3" {...line} />
    <ellipse cx="32" cy="35" rx="4" ry="2.8" fill={INK} />
    <path d="M27 47h10" {...line} strokeWidth="3.6" />
    <g fill="#FF8FB1"><ellipse cx="10" cy="43" rx="6" ry="4.5" /><ellipse cx="54" cy="43" rx="6" ry="4.5" /></g>
  </g>,
  // ตกใจ
  <g key="shock">
    <path d="M13 17q6-8 13-3M51 17q-6-8-13-3" {...line} />
    <g fill="#fff" stroke={INK} strokeWidth="2.4"><circle cx="21" cy="28" r="8" /><circle cx="43" cy="28" r="8" /></g>
    {dot(21, 28, 2.2)}{dot(43, 28, 2.2)}
    {nose}
    <ellipse cx="32" cy="51" rx="8" ry="10" fill={INK} />
  </g>,
];

export default function Face({ face, seat, className }: { face: number; seat: Seat; className?: string }) {
  const { fur, muzzle } = FUR[seat], puffed = face === 4;
  return (
    <svg viewBox="-3 -3 70 70" className={className} aria-hidden>
      <g fill={fur} stroke={INK} strokeWidth="2.6">
        <circle cx="12" cy="12" r="10" /><circle cx="52" cy="12" r="10" />
        {puffed && <><circle cx="11" cy="43" r="12.5" /><circle cx="53" cy="43" r="12.5" /></>}
        <circle cx="32" cy="34" r={puffed ? 24 : 28} />
      </g>
      {/* the cheeks run into the head without a line across them */}
      {puffed && <g fill={fur}><circle cx="13.500" cy="42" r="10.500" /><circle cx="50.500" cy="42" r="10.500" /></g>}
      <ellipse cx="32" cy="46" rx={puffed ? 12 : 16} ry={puffed ? 10 : 14} fill={muzzle} />
      {EXPRESSIONS[face]}
    </svg>
  );
}
