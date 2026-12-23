"use client";
import { useState } from "react";
import { Choices, Parts } from "../christmas/Decor";
import { SceneChips } from "../Backdrop";
import NookPicker from "../nook/NookPicker";
import { decorSets, dress, growSets, hangs, potArts, potShapes, pots, soils, species, type GrowDoc, type GrowLook } from "@/lib/grow";

const PARTS = { sets: "ชุดพร้อมใช้", plant: "ต้นไม้", pot: "กระถาง", hang: "ของแขวน", daily: "ของรายวัน", around: "รอบกระถาง", scene: "ฉาก" };
type Part = keyof typeof PARTS;

/** Everything that shapes the plant, one small shelf at a time. */
export default function PlantLook({ doc, set }: { doc: GrowDoc; set: (p: Partial<GrowDoc>) => void }) {
  const [part, setPart] = useState<Part>("plant");
  const pick = (key: keyof GrowLook) => (value: number) => set({ [key]: value });
  return (
    <div className="space-y-4">
      <Parts label="ส่วนของต้นไม้" items={PARTS} value={part} change={setPart} />
      {part === "sets" && (
        <>
          <Choices label="เลือกชุดแล้วแต่งต่อได้ทุกส่วน" names={growSets.map((s) => s.name)} value={growSets.findIndex((s) => Object.entries(dress(s.look)).every(([k, v]) => doc[k as keyof GrowLook] === v))} change={(i) => set(dress(growSets[i].look))} />
          <p className="text-xs text-ink-soft">เปลี่ยนเฉพาะหน้าตา ชื่อต้นไม้ ข้อความ และรูปที่ใส่ไว้อยู่ครบ</p>
        </>
      )}
      {part === "plant" && (
        <>
          <Choices label="พันธุ์ไม้" names={species.map((s) => s.name)} swatches={species.map((s) => s.bloom)} value={doc.species} change={pick("species")} />
          <p className="text-sm">{species[doc.species].name}: {species[doc.species].note}</p>
        </>
      )}
      {part === "pot" && (
        <>
          <Choices label="ทรงกระถาง" names={potShapes} value={doc.potShape} change={pick("potShape")} />
          <Choices label="สี" names={pots.map((p) => p.name)} swatches={pots.map((p) => p.color)} value={doc.pot} change={pick("pot")} />
          <Choices label="ลายนูน" names={potArts} value={doc.potArt} change={pick("potArt")} />
          <Choices label="หน้าดิน" names={soils} value={doc.soil} change={pick("soil")} />
        </>
      )}
      {part === "hang" && (
        <>
          <Choices label="แขวนบนต้น" names={hangs} value={doc.hang} change={pick("hang")} />
          <p className="text-xs text-ink-soft">ของแขวนจะค่อย ๆ โตไปพร้อมกับต้นไม้</p>
        </>
      )}
      {part === "daily" && (
        <>
          <Choices label="ธีมของที่ปลดล็อกวันละชิ้น" names={decorSets.map((s) => s.name)} value={doc.set} change={pick("set")} />
          <ol className="list-inside list-decimal text-sm">{decorSets[doc.set].items.map((name) => <li key={name}>{name}</li>)}</ol>
          <p className="text-xs text-ink-soft">โตครบแต่ละวันได้ของเพิ่ม 1 ชิ้นตามลำดับนี้</p>
        </>
      )}
      {part === "around" && <NookPicker value={doc} set={set} />}
      {part === "scene" && <SceneChips value={doc.scene} onChange={pick("scene")} />}
    </div>
  );
}
