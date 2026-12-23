"use client";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./CakeScene"), (
  <div className="grid h-full place-items-center text-sm text-ink-soft">กำลังจัดเค้ก…</div>
));
