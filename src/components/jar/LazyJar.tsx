"use client";
import SceneLoading from "../three/SceneLoading";
import { lazyScene } from "../three/lazyScene";

export const { Scene, preload } = lazyScene(() => import("./JarScene"), <SceneLoading label="กำลังเตรียมขวดโหล…" />);
