"use client";

import Link from "@/components/FeedbackLink";
import { usePricing, refreshPricing } from "@/lib/siteFlags";

/**
 * For gift types that need at least Lover (snow globe, growing tree): say up front, not at the last step,
 * whether it can be sent today. Nothing shows until both switches are known, or once the gift is unlocked.
 */
export default function PaidOnlyNotice({ unlocked, what }: { unlocked: boolean; what: string }) {
  const mode = usePricing();
  if (unlocked || mode === "loading" || mode === "paid") return null;
  if (mode === "unknown") return <p role="status" className="mb-4 text-center">ตรวจราคาไม่ได้ แต่งต่อได้ฟรี <button className="min-h-11 underline" onClick={refreshPricing}>ลองอีกครั้ง</button></p>;
  if (mode === "free") return <p className="sticker-sm mx-auto mb-5 max-w-xl bg-mint p-3 text-center text-sm font-bold">ช่วงนี้ส่ง{what}ได้ฟรี เลือกแพ็ก Lover หรือ Forever ตอนส่งได้เลย</p>;
  return (
    <p role="status" className="sticker-sm mx-auto mb-5 max-w-xl bg-butter p-3 text-center text-sm">
      ตอนนี้ยังไม่เปิดรับชำระเงิน จึงยังส่ง{what}ไม่ได้ แต่งและดูตัวอย่างได้ก่อน หรือเลือกของขวัญที่ส่งฟรีได้ เช่น{" "}
      <Link href="/bouquet" className="underline">ช่อดอกไม้</Link> หรือ <Link href="/jar" className="underline">ขวดโหล</Link>
    </p>
  );
}
