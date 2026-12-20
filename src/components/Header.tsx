"use client";

import Link from "@/components/FeedbackLink";
import { useEffect, useRef, useState } from "react";
import { LogoMark, LogoWord } from "./Doodles";
import { currentUserId, supabase } from "@/lib/supabase";
import { startGifts } from "@/lib/startGifts";
import { useAccount } from "@/lib/account";

const PRODUCTS = [
  { href: "/bouquet", label: "ช่อดอกไม้ 3D" },
  { href: "/card", label: "การ์ดอวยพร 3D" },
  { href: "/cake", label: "เค้กวันเกิด" },
  { href: "/crochet", label: "ตุ๊กตาถัก" },
  { href: "/photobooth", label: "โฟโต้บูธ" },
  { href: "/ask", label: "บอกรัก" },
  { href: "/jar", label: "ขวดโหลเปิดเมื่อ…" },
  { href: "/grow", label: "ต้นไม้ที่โตทุกวัน" },
  { href: "/snowglobe", label: "ลูกแก้วหิมะ 3D" },
  { href: "/christmas", label: "ต้นคริสต์มาส" },
];

const LINKS = [
  { href: "/gifts", label: "ไอเดียของขวัญ" },
  { href: "/#pricing", label: "ราคา" },
  { href: "/#faq", label: "คำถามที่พบบ่อย" },
];

function Brand({ compact }: { compact: boolean }) {
  return (
    <Link href="/" aria-label="presentmellow — หน้าแรก" className="flex min-w-0 items-center gap-2 rounded-xl outline-offset-4">
      <LogoMark size={compact ? 32 : 46} />
      <LogoWord height={compact ? 18 : 25} className="min-w-0 shrink h-auto" />
    </Link>
  );
}

/** Round account button: a person icon for guests, the first letter of the name once signed in. */
function AccountButton() {
  const account = useAccount();
  if (account === undefined) return <span className="size-10 shrink-0" aria-hidden />;
  const member = account && !account.guest;
  return (
    <Link
      href={member ? "/account" : "/login"}
      aria-label={member ? `บัญชีของ ${account.username}` : "เข้าสู่ระบบ"}
      title={member ? account.username : "เข้าสู่ระบบ"}
      className={`grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink font-bold ${member ? "bg-pink-deep" : "bg-white hover:bg-lilac"}`}
    >
      {member ? (
        <span aria-hidden>{Array.from(account.username)[0]?.toUpperCase()}</span>
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M4.5 20c.8-4 3.8-5.8 7.5-5.8s6.7 1.8 7.5 5.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </Link>
  );
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-pink-deep px-1 text-xs text-ink">
      {n}
    </span>
  );
}

/**
 * `container` = the page's own column (max-width + horizontal padding), so the logo and nav line up
 * with the content under them. Full-bleed builders keep the default, which spans the whole width.
 * `compact` (builders) is a slim, non-sticky bar with just the logo and "my gifts"; the full bar
 * (home, my gifts) sticks to the top with a product menu and a call-to-action.
 */
export default function Header({ compact = false, container = "px-4 sm:px-8" }: { compact?: boolean; container?: string }) {
  const [unread, setUnread] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false); // mobile panel
  const [shop, setShop] = useState(false); // desktop product dropdown
  const shopRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (compact) return;
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [compact]);

  // close the dropdown on outside click / Escape
  useEffect(() => {
    if (!shop && !menu) return;
    const onDown = (e: PointerEvent) => {
      if (shop && shopRef.current && !shopRef.current.contains(e.target as Node)) setShop(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShop(false);
        setMenu(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [shop, menu]);

  if (compact) {
    return (
      <header className={`mx-auto flex w-full items-center justify-between gap-3 py-2 ${container}`}>
        <Brand compact />
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/my" className="relative rounded-full px-3 py-1.5 hover:bg-lilac">
            ของขวัญของฉัน
            <Badge n={unread} />
          </Link>
          <AccountButton />
        </nav>
      </header>
    );
  }

  const close = () => {
    setMenu(false);
    setShop(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b-2 backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-200 ${
        scrolled || menu ? "border-ink/15 bg-paper/90 shadow-[0_6px_18px_-10px_rgba(59,47,74,0.35)]" : "border-transparent bg-paper/60"
      }`}
    >
      <div className={`mx-auto flex w-full items-center justify-between gap-3 py-2.5 ${container}`}>
        <Brand compact={false} />

        {/* desktop nav */}
        <nav aria-label="เมนูหลัก" className="hidden items-center gap-1 text-sm font-semibold lg:flex">
          <div ref={shopRef} className="relative">
            <button
              type="button"
              aria-expanded={shop}
              aria-haspopup="true"
              onClick={() => setShop((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 hover:bg-lilac aria-expanded:bg-lilac"
            >
              ของขวัญ
              <svg viewBox="0 0 12 12" className={`h-3 w-3 transition ${shop ? "rotate-180" : ""}`} aria-hidden>
                <path d="M2 4.2 6 8l4-3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {shop && (
              <div className="sticker-sm absolute left-0 top-full mt-2 grid w-72 grid-cols-2 gap-1 bg-white p-2 pop-in">
                {PRODUCTS.map((p) => (
                  <Link key={p.href} href={p.href} onClick={close} className="rounded-xl px-3 py-2 font-medium hover:bg-pink">
                    {p.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3.5 py-2 hover:bg-lilac">
              {l.label}
            </Link>
          ))}
          <Link href="/my" className="relative rounded-full px-3.5 py-2 hover:bg-lilac">
            ของขวัญของฉัน
            <Badge n={unread} />
          </Link>
          <span className="ml-1"><AccountButton /></span>
          <Link href="/#products" onClick={(e) => startGifts(e, close)} className="btn btn-primary ml-2 !px-4 !py-2 text-sm">
            เริ่มทำของขวัญ
          </Link>
        </nav>

        {/* mobile: my gifts + hamburger */}
        <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
          <AccountButton />
          <Link href="/my" aria-label="ของขวัญของฉัน" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-lilac">
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
              <rect x="3.5" y="9" width="17" height="11" rx="2.5" fill="#ffd9e2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M3 9h18M12 9v11M12 9c-1-4-5-4-5-1.5C7 9 9 9 12 9zm0 0c1-4 5-4 5-1.5C17 9 15 9 12 9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <Badge n={unread} />
          </Link>
          <button
            type="button"
            aria-label={menu ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            onClick={() => setMenu((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink bg-white"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
              {menu ? (
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menu && (
        <nav id="mobile-menu" aria-label="เมนูหลัก" className={`mx-auto w-full pb-4 lg:hidden ${container}`}>
          <p className="px-1 pb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">เลือกของขวัญ</p>
          <div className="grid grid-cols-2 gap-2">
            {PRODUCTS.map((p) => (
              <Link key={p.href} href={p.href} onClick={close} className="sticker-sm bg-white px-3 py-2.5 text-sm font-semibold">
                {p.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-sm font-semibold">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={close} className="py-1.5 underline decoration-pink-deep decoration-2 underline-offset-4">
                {l.label}
              </Link>
            ))}

          </div>
          <Link href="/#products" onClick={(e) => startGifts(e, close)} className="btn btn-primary mt-3 w-full">
            เริ่มทำของขวัญ
          </Link>
        </nav>
      )}
    </header>
  );
}
