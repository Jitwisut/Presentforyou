"use client";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./CardScene"), (
  <p className="grid h-full place-items-center text-sm text-ink-soft">กำลังเตรียมการ์ด…</p>
));
