"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoMark } from "./Doodles";
import { currentUserId, supabase } from "@/lib/supabase";

export default function Header({ compact = false }: { compact?: boolean }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const uid = await currentUserId();
      if (!uid) return;
      const [r, a] = await Promise.all([
        supabase().from("replies").select("id", { count: "exact", head: true }).eq("seen", false),
        supabase().from("answers").select("gift_id", { count: "exact", head: true }).eq("seen", false),
      ]);
      if (alive) setUnread((r.count ?? 0) + (a.count ?? 0));
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <header className={`flex items-center justify-between gap-3 px-4 sm:px-8 ${compact ? "py-2" : "py-4"}`}>
      <Link href="/" className="flex items-center gap-2">
        <LogoMark size={compact ? 30 : 38} />
        <span className="font-display text-xl font-bold tracking-tight">
          present<span className="text-pink-deep">for</span>you
        </span>
      </Link>
      <nav className="flex items-center gap-2 text-sm font-semibold">
        <Link href="/my" className="relative rounded-full px-3 py-1.5 hover:bg-lilac">
          ของขวัญของฉัน
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-pink-deep px-1 text-[11px] text-white">
              {unread}
            </span>
          )}
        </Link>
      </nav>
    </header>
  );
}
