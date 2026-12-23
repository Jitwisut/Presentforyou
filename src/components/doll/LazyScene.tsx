"use client";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./DollScene"), (
  <div className="grid h-full place-items-center text-sm text-ink-soft">กำลังม้วนไหมพรม…</div>
));
