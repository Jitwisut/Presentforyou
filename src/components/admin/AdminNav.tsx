"use client";

import { useEffect, useRef } from "react";
import Link from "@/components/FeedbackLink";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "ภาพรวม", icon: "▦" },
  { href: "/admin/orders", label: "ออเดอร์และการชำระเงิน", icon: "฿" },
  { href: "/admin/gifts", label: "ของขวัญทั้งหมด", icon: "✿" },
  { href: "/admin/reports", label: "รายงานเนื้อหา", icon: "⚑" },
  { href: "/admin/plans", label: "แพ็กเกจและราคา", icon: "≡" },
  { href: "/admin/payments", label: "บัญชีรับเงิน", icon: "◎" },
  { href: "/admin/errors", label: "ข้อผิดพลาด", icon: "⚠" },
  { href: "/admin/settings", label: "ตั้งค่า", icon: "⚙" },
];

export default function AdminNav() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = nav.current!;
    const center = () => {
      const active = el.querySelector<HTMLElement>('[aria-current="page"]');
      if (active && el.scrollWidth > el.clientWidth) {
        el.scrollLeft += active.getBoundingClientRect().left - el.getBoundingClientRect().left + (active.offsetWidth - el.clientWidth) / 2;
      }
    };
    const resize = new ResizeObserver(center);
    resize.observe(el);
    return () => resize.disconnect();
  }, [path]);
  return (
    <nav ref={nav} aria-label="เมนูผู้ดูแล" className="admin-tabs flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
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
