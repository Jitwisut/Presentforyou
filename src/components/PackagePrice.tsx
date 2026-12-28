"use client";

import { usePricing } from "@/lib/siteFlags";

/**
 * `regular` is for pages that explain the packages: until the promotion is known they show the regular price, which is
 * always true, so search and AI crawlers read a number. Checkout leaves it out and never shows a price it has not checked.
 */
export default function PackagePrice({ price, regular, en }: { price: number; regular?: boolean; en?: boolean }) {
  const mode = usePricing();
  if (en) {
    if (!price || mode === "free") return <>Free</>;
    if (mode === "loading" || mode === "unknown") return <>{`Regular price ฿${price} per gift`}</>;
    return <>{`฿${price} per gift${mode === "paused" ? " (payments paused)" : ""}`}</>;
  }
  if (!price || mode === "free") return <>ฟรี</>;
  if (regular && (mode === "loading" || mode === "unknown")) return <>ปกติ {price} บาทต่อชิ้น</>;
  if (mode === "unknown") return <>ตรวจราคาไม่ได้</>;
  if (mode === "loading") return <>กำลังตรวจราคา…</>;
  return <>{price} บาทต่อชิ้น{mode === "paused" && " (ปิดรับชำระ)"}</>;
}
