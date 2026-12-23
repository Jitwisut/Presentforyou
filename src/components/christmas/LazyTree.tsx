"use client";
import { lazyScene } from "../three/lazyScene";

// The drawn tree is already on screen while this loads, so nothing covers it.
export const { Scene, preload } = lazyScene(() => import("./TreeScene"), null);
