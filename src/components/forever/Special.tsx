"use client";
import { lazy, Suspense } from "react";
import { useForeverItem } from "@/lib/forever";
import type { GiftType } from "@/lib/gifts";

export type SpecialType = Exclude<GiftType, "countdown">;
export interface SpecialProps { position?: [number, number, number]; scale?: number; night?: boolean; /** card: lying open */ open?: boolean }
const Items = lazy(() => import("./items"));

/** The golden item a Forever gift adds to its scene. Its code only loads for gifts that carry one. */
export default function Special({ type, ...place }: SpecialProps & { type: SpecialType }) {
  return useForeverItem(type) ? <Suspense fallback={null}><Items type={type} {...place} /></Suspense> : null;
}
