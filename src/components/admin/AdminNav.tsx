"use client";

import Link from "@/components/FeedbackLink";
import { usePathname } from "next/navigation";
import { useCenterActive } from "@/lib/useCenterActive";

const ITEMS = [
  { href: "/admin", label: "ภาพรวม", icon: "▦" },
  { href: "/admin/orders", label: "ออเดอร์และการชำระเงิน", icon: "฿" },
  { href: "/admin/gifts", label: "ของขวัญทั้งหมด", icon: "✿" },
  { href: "/admin/reports", label: "รายงานเนื้อหา", icon: "⚑" },
  { href: "/admin/reviews", label: "รีวิว", icon: "★" },
  { href: "/admin/plans", label: "แพ็กเกจและราคา", icon: "≡" },
  { href: "/admin/payments", label: "บัญชีรับเงิน", icon: "◎" },
  { href: "/admin/errors", label: "ข้อผิดพลาด", icon: "⚠" },
  { href: "/admin/settings", label: "ตั้งค่า", icon: "⚙" },
];

export default function AdminNav() {
  const path = usePathname();
  const nav = useCenterActive<HTMLElement>('[aria-current="page"]', path);
  return (
    <nav ref={nav} aria-label="เมนูผู้ดูแล" className="scroll-tabs flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
      {ITEMS.map((it) => {
        const on = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-sm font-bold whitespace-nowrap ${
              on ? "border-ink bg-ink text-white" : "border-transparent hover:border-ink hover:bg-lilac"
            }`}
          >
            <span aria-hidden="true" className="w-4 text-center">{it.icon}</span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
