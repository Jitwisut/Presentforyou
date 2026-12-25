"use client";

import { useEffect, useState } from "react";
import type { Extras } from "@/lib/forever";
import Modal from "../Modal";
import { LetterDoodle } from "../Doodles";
import Falling from "./Falling";
import GiftBox, { OPENING_MS } from "./GiftBox";

/** The envelope page in small: tap the box, it opens, and the effect falls. */
export default function ExtrasPreview({ extras, close }: { extras: Extras; close: () => void }) {
  const [stage, setStage] = useState<"box" | "opening" | "done">("box");
  useEffect(() => {
    if (stage !== "opening") return;
    const t = setTimeout(() => setStage("done"), OPENING_MS);
    return () => clearTimeout(t);
  }, [stage]);
  const falls = extras.effect && (stage === "done" || !extras.box);
  return (
    <Modal title="ตัวอย่างตอนผู้รับเปิด" close={close}>
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 overflow-hidden bg-paper px-5 py-8 text-center text-ink">
        {falls && <Falling effect={extras.effect!} className="absolute" />}
        <h2 className="font-display text-2xl font-bold">{stage === "done" ? "แล้วของขวัญก็โผล่มา" : "ผู้รับจะเห็นแบบนี้"}</h2>
        {extras.box ? (
          <button type="button" className="rounded-3xl p-4" aria-label="แตะเพื่อเปิดกล่อง" onClick={() => setStage(stage === "box" ? "opening" : "box")}>
            <GiftBox key={stage === "box" ? "shut" : "open"} box={extras.box} seal={extras.seal} opening={stage !== "box"} className="h-52 w-56" />
          </button>
        ) : <LetterDoodle className="h-52 w-52" />}
        <div className="relative flex flex-wrap justify-center gap-2">
          {extras.box && <button type="button" className="btn btn-primary" disabled={stage === "opening"} onClick={() => setStage(stage === "box" ? "opening" : "box")}>{stage === "done" ? "ดูอีกครั้ง" : "แตะเพื่อเปิด"}</button>}
          <button type="button" className="btn btn-ghost" onClick={close}>ปิดตัวอย่าง</button>
        </div>
      </div>
    </Modal>
  );
}
