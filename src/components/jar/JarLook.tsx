"use client";
import { useState } from "react";
import { Choices, Parts } from "../christmas/Decor";
import { SceneChips } from "../Backdrop";
import NookPicker from "../nook/NookPicker";
import {
  TAG_MAX, dress, fillings, folds, glasses, jarSets, lamps, lids, necks, ribbons, shapes, stickers, tagStyles,
  type JarDoc, type JarLook as Look,
} from "@/lib/jar";

const PARTS = { sets: "ชุดพร้อมใช้", body: "ขวด", lid: "ฝา", neck: "คอขวด", fold: "แบบพับ", inside: "ในขวด", around: "รอบขวด", scene: "ฉาก" };
type Part = keyof typeof PARTS;
/** The bow is the first neck style and only shows once it has a colour; "nothing" is a bow without one. */
const NECKS = ["ไม่ใส่", ...necks];

/** Everything that shapes the jar, one small shelf at a time. */
export default function JarLook({ doc, set }: { doc: JarDoc; set: (p: Partial<JarDoc>) => void }) {
  const [part, setPart] = useState<Part>("sets");
  const pick = (key: keyof Look) => (value: number) => set({ [key]: value });
  const bare = !doc.neck && !doc.ribbon;
  return (
    <div className="space-y-4">
      <Parts label="ส่วนของขวดโหล" items={PARTS} value={part} change={setPart} />
      {part === "sets" && (
        <>
          <Choices label="เลือกชุดแล้วแต่งต่อได้ทุกส่วน" names={jarSets.map((s) => s.name)} value={jarSets.findIndex((s) => Object.entries(dress(s.look)).every(([k, v]) => doc[k as keyof Look] === v))} change={(i) => set(dress(jarSets[i].look))} />
          <p className="text-xs text-ink-soft">เปลี่ยนเฉพาะหน้าตาขวด จดหมายและป้ายที่เขียนไว้อยู่ครบ</p>
        </>
      )}
      {part === "body" && (
        <>
          <Choices label="ทรงขวด" names={shapes} value={doc.shape} change={pick("shape")} />
          <Choices label="สีขวด" names={glasses.map((g) => g.name)} swatches={glasses.map((g) => g.tint)} value={doc.glass} change={pick("glass")} />
          <Choices label="สติกเกอร์นูนบนแก้ว" names={stickers} value={doc.sticker} change={pick("sticker")} />
        </>
      )}
      {part === "lid" && <Choices label="ฝาขวด" names={lids} value={doc.lid} change={pick("lid")} />}
      {part === "neck" && (
        <>
          <Choices label="ของที่คอขวด" names={NECKS} value={bare ? 0 : doc.neck + 1} change={(i) => set(i ? { neck: i - 1, ribbon: i === 1 ? doc.ribbon || 1 : doc.ribbon } : { neck: 0, ribbon: 0 })} />
          {!bare && <Choices label="สี" names={ribbons.map((r, i) => (i ? r.name : "สีของแบบนี้")).slice(doc.neck ? 0 : 1)} swatches={ribbons.map((r) => r.color || "conic-gradient(#ff8fb0, #ffd257, #8fd4ff, #ff8fb0)").slice(doc.neck ? 0 : 1)} value={doc.neck ? doc.ribbon : doc.ribbon - 1} change={(i) => set({ ribbon: doc.neck ? i : i + 1 })} />}
          <label className="block text-sm font-bold">
            ป้ายชื่อติดขวด (ไม่บังคับ)
            <input className="field mt-1 text-base font-normal" maxLength={TAG_MAX} value={doc.tag} onChange={(e) => set({ tag: e.target.value })} placeholder="เช่น ขวดแห่งกำลังใจ" />
          </label>
          {!!doc.tag.trim() && <Choices label="แบบป้าย" names={tagStyles} value={doc.tagStyle} change={pick("tagStyle")} />}
        </>
      )}
      {part === "fold" && (
        <>
          <Choices label="พับจดหมายเป็น" names={folds} value={doc.fold} change={pick("fold")} />
          <p className="text-xs text-ink-soft">สีของแต่ละใบเลือกได้ในแท็บจดหมาย{!doc.letters.length && " ตอนนี้ในขวดเป็นตัวอย่าง"}</p>
        </>
      )}
      {part === "inside" && (
        <>
          <Choices label="รองก้นขวด" names={fillings} value={doc.filling} change={pick("filling")} />
          <Choices label="ไฟในขวด" names={lamps} value={doc.lamp} change={pick("lamp")} />
        </>
      )}
      {part === "around" && <NookPicker value={doc} set={set} />}
      {part === "scene" && <SceneChips value={doc.scene} onChange={pick("scene")} />}
    </div>
  );
}
