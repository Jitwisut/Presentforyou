"use client";
import { BouquetDoodle } from "../Doodles";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./BouquetScene"), (
  <div className="grid h-full w-full place-items-center">
    <div className="flex flex-col items-center gap-2 text-ink-soft">
      <BouquetDoodle className="wiggle h-40 w-40 opacity-80" />
      <span className="text-sm">กำลังเด็ดดอกไม้…</span>
    </div>
  </div>
));
