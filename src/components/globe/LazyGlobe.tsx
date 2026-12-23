"use client";
import SceneLoading from "../three/SceneLoading";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./Scene"), <SceneLoading label="กำลังเป่าลูกแก้ว…" />);
