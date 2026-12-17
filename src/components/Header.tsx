"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoFull } from "./Doodles";
import { currentUserId, supabase } from "@/lib/supabase";

/**
 * `container` = the page's own column (max-width + horizontal padding), so the logo and nav line up
 * with the content under them. Full-bleed builders keep the default, which spans the whole width.
 */
export default function Header({ compact = false, container = "px-4 sm:px-8" }: { compact?: boolean; container?: string }) {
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
    <header className={`mx-auto flex w-full items-center justify-between gap-3 ${container} ${compact ? "py-2" : "py-4"}`}>
      <Link href="/" aria-label="presentforyou — หน้าแรก" className="flex items-center">
        <LogoFull width={compact ? 92 : 128} />
      </Link>
      <nav className="flex items-center gap-2 text-sm font-semibold">
        <Link href="/my" className="relative rounded-full px-3 py-1.5 hover:bg-lilac">
          ของขวัญของฉัน
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-pink-deep px-1 text-xs text-ink">
              {unread}
            </span>
          )}
        </Link>
      </nav>
    </header>
  );
}
