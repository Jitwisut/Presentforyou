"use client";

import { useState } from "react";
import type { GiftRow } from "@/lib/gifts";
import { formatThaiDate } from "@/lib/media";
import { FREE_DRAFT_DAYS } from "@/lib/packages";
import { useFreeEnds, usePricing } from "@/lib/siteFlags";

/** A draft that got its package in free mode has to be sent soon after free mode ends: say until when. */
export default function FreeDraftNote<P>({ gift }: { gift: GiftRow<P> | null }) {
  const mode = usePricing(), ends = useFreeEnds();
  const [now] = useState(() => Date.now());
  if (gift?.status !== "draft" || !gift.free_unlocked_at) return null;
  if (mode === "free") return <p className="text-xs leading-5 text-ink-soft">แพ็กฟรีนี้ใช้ได้ถึง {FREE_DRAFT_DAYS} วันหลังช่วงส่งฟรีจบ</p>;
  if (!ends) return null; // still loading, or the price check failed
  return (
    <p className="sticker-sm bg-butter p-3 text-sm">
      {Date.parse(ends) > now ? <>ช่วงส่งฟรีจบแล้ว ส่งชิ้นนี้ภายใน <b>{formatThaiDate(ends)}</b> เพื่อใช้แพ็กฟรี</>
        : <>แพ็กฟรีของชิ้นนี้หมดเวลาแล้ว ของขวัญที่แต่งไว้ยังอยู่ครบ เมื่อกดส่งจะให้เลือกแพ็กใหม่</>}
    </p>
  );
}
