"use client";
import { useState } from "react";
import { Choices } from "../christmas/Decor";
import Tabs from "../Tabs";
import { bases, pals, palShelves, type Nook } from "@/lib/nook";

/** Chooses the ground and the two things standing beside a jar or a plant. */
export default function NookPicker({ value, set }: { value: Nook; set: (p: Partial<Nook>) => void }) {
  const [side, setSide] = useState<"left" | "right">("left");
  return (
    <>
      <Tabs label="ข้างที่จะวางของ" items={{ left: `ซ้าย · ${pals[value.left]}`, right: `ขวา · ${pals[value.right]}` }} value={side} onChange={setSide} />
      <button type="button" className="chip min-h-11 text-sm" aria-pressed={!value[side]} onClick={() => set({ [side]: 0 })}>ไม่วางอะไรข้างนี้</button>
      {Object.entries(palShelves).map(([name, kinds]) => (
        <Choices key={name} label={name} names={kinds.map((k) => pals[k])} value={kinds.indexOf(value[side])} change={(i) => set({ [side]: kinds[i] })} />
      ))}
      <Choices label="พื้นรอง" names={bases} value={value.base} change={(base) => set({ base })} />
    </>
  );
}
