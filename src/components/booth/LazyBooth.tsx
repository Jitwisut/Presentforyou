"use client";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./BoothScene"), (
  <div className="grid h-full place-items-center text-ink-soft">กำลังเปิดตู้…</div>
));
