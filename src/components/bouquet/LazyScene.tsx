"use client";

import dynamic from "next/dynamic";
import { BouquetDoodle } from "../Doodles";

/** The 3D bundle loads after first paint; until then a doodle keeps the page alive (no blank spinner). */
const LazyScene = dynamic(() => import("./BouquetScene"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center">
      <div className="flex flex-col items-center gap-2 text-ink-soft">
        <BouquetDoodle className="wiggle h-40 w-40 opacity-80" />
        <span className="text-sm">กำลังเด็ดดอกไม้…</span>
      </div>
    </div>
  ),
});

export default LazyScene;
