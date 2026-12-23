"use client";
import SceneLoading from "../three/SceneLoading";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./PlantScene"), <SceneLoading label="กำลังปลูกต้นไม้…" />);
