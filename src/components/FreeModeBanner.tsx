"use client";

import { usePathname } from "next/navigation";
import { useFreeMode } from "@/lib/siteFlags";
import { isEnglish } from "@/lib/lang";

// Recipients, invite links and the admin panel never show the promotion, and in a game room it would push the controls off small phones.
const HIDDEN = /^\/(admin|g|join|line)(\/|$)|^\/(windows|kitchen)\/./;

/** Thin bar above every sender page while the admin's free mode is on. */
export default function FreeModeBanner() {
  const free = useFreeMode();
  const pathname = usePathname();
  if (!free || HIDDEN.test(pathname)) return null;
  return (
    <p role="status" className="border-b-2 border-ink bg-butter px-4 py-2 text-center text-sm font-bold">
      {isEnglish(pathname)
        ? "🎁 Every package is free right now, including Lover, Darling and Forever"
        : "🎁 ช่วงนี้ส่งฟรีทุกแพ็ก · Lover Darling และ Forever ไม่ต้องโอน"}
    </p>
  );
}
