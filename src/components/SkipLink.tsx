"use client";

import { usePathname } from "next/navigation";
import { isEnglish } from "@/lib/lang";

export default function SkipLink() {
  const en = isEnglish(usePathname());
  return <a className="skip-link" href="#main-content" lang={en ? "en" : undefined}>{en ? "Skip to main content" : "ข้ามไปยังเนื้อหาหลัก"}</a>;
}
