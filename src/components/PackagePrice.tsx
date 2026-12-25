"use client";

import { usePricing } from "@/lib/siteFlags";

export default function PackagePrice({ price }: { price: number }) {
  const mode = usePricing();
  if (!price || mode === "free") return <>ฟรี</>;
  if (mode === "unknown") return <>ตรวจราคาไม่ได้</>;
  if (mode === "loading") return <>กำลังตรวจราคา…</>;
  return <>{price} บาทต่อชิ้น{mode === "paused" && " (ปิดรับชำระ)"}</>;
}
