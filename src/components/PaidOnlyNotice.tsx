"use client";

import Link from "@/components/FeedbackLink";
import { PACKAGES } from "@/lib/packages";
import { usePricing, refreshPricing } from "@/lib/siteFlags";

/** Reserve the same space while pricing loads so the 3D controls stay under the user's finger. */
export default function PaidOnlyNotice({ unlocked, what }: { unlocked: boolean; what: string }) {
  const mode = usePricing();
  if (unlocked) return null;
  const color = mode === "paused" || mode === "unknown" ? "bg-butter" : mode === "free" ? "bg-mint" : "bg-white";
  return (
    <div role="status" className={`sticker-sm mx-auto mb-5 grid min-h-20 max-w-xl place-items-center px-3 py-2 text-center text-sm sm:min-h-16 ${color}`}>
      {mode === "loading" && <p>กำลังตรวจแพ็กเกจสำหรับส่ง{what}…</p>}
      {mode === "free" && <p className="font-bold">ช่วงนี้ส่ง{what}ได้ฟรี เลือกแพ็ก Lover ขึ้นไปตอนส่งได้เลย</p>}
      {mode === "paid" && <p>ส่ง{what}ด้วย Lover {PACKAGES.lover.price} บาท Darling {PACKAGES.darling.price} บาท หรือ Forever {PACKAGES.forever.price} บาท</p>}
      {mode === "unknown" && <p>ตรวจราคาไม่ได้ แต่งต่อได้ฟรี <button className="min-h-11 underline" onClick={refreshPricing}>ลองอีกครั้ง</button></p>}
      {mode === "paused" && (
        <p>ยังไม่เปิดรับชำระเงิน จึงส่ง{what}ไม่ได้<br />
          ส่งฟรีได้ที่ <Link href="/bouquet" className="inline-block min-h-11 px-1 leading-[44px] underline">ช่อดอกไม้</Link>
          หรือ <Link href="/jar" className="inline-block min-h-11 px-1 leading-[44px] underline">ขวดโหล</Link>
        </p>
      )}
    </div>
  );
}
