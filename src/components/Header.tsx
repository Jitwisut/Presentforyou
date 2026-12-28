"use client";

import { usePathname } from "next/navigation";
import Link from "@/components/FeedbackLink";
import { useEffect, useRef, useState } from "react";
import { LogoMark, LogoWord } from "./Doodles";
import { currentUserId, supabase } from "@/lib/supabase";
import { startGifts } from "@/lib/startGifts";
import { useAccount } from "@/lib/account";
import { enPath } from "@/lib/lang";

const PRODUCTS = [
  { href: "/bouquet", label: "ช่อดอกไม้ 3D" },
  { href: "/card", label: "การ์ดอวยพร 3D" },
  { href: "/cake", label: "เค้กวันเกิด" },
  { href: "/crochet", label: "ตุ๊กตาถัก" },
  { href: "/photobooth", label: "โฟโต้บูธ" },
  { href: "/ask", label: "บอกรัก" },
  { href: "/jar", label: "ขวดโหลเปิดเมื่อ…" },
  { href: "/countdown", label: "นับถอยหลังด้วยกัน" },
  { href: "/grow", label: "ต้นไม้ที่โตทุกวัน" },
  { href: "/snowglobe", label: "ลูกแก้วหิมะ 3D" },
  { href: "/christmas", label: "ต้นคริสต์มาส" },
];

const LINKS = [
  { href: "/gifts", label: "ไอเดียของขวัญ" },
  { href: "/wishes", label: "คำอวยพร" },
  { href: "/#pricing", label: "ราคา" },
  { href: "/#faq", label: "คำถามที่พบบ่อย" },
];

function Brand({ compact }: { compact: boolean }) {
  return (
    <Link href="/" aria-label="presentmellow — หน้าแรก" className="flex min-w-0 items-center gap-2 rounded-xl outline-offset-4 max-[22rem]:gap-1">
      <LogoMark size={compact ? 32 : 40} className="shrink-0 max-[22rem]:max-h-8" />
      <LogoWord height={compact ? 18 : 21} className="min-w-0 shrink h-auto" />
    </Link>
  );
}

/** Round account button: a person icon for guests, the first letter of the name once signed in. */
function AccountButton() {
  const account = useAccount();
  if (account === undefined) return <span className="size-11 shrink-0" aria-hidden />;
  const member = account && !account.guest;
  return (
    <Link
      href={member ? "/account" : "/login"}
      aria-label={member ? `บัญชีของ ${account.username}` : "เข้าสู่ระบบ"}
      title={member ? account.username : "เข้าสู่ระบบ"}
      className={`grid size-11 shrink-0 place-items-center justify-center rounded-full border-2 border-ink font-bold ${member ? "bg-pink-deep" : "bg-white hover:bg-lilac"}`}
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

/** Opens this page in English, or the English home page while this one is only in Thai. */
function EnglishLink({ pathname, className = "" }: { pathname: string; className?: string }) {
  return (
    <a href={enPath(pathname) ?? "/en"} hrefLang="en" lang="en" aria-label="EN: English version" title="English"
      className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold hover:bg-lilac ${className}`}>
      EN
    </a>
  );
}

function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden>
      <rect x="3.5" y="9" width="17" height="11" rx="2.5" fill="#ffd9e2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M3 9h18M12 9v11M12 9c-1-4-5-4-5-1.5C7 9 9 9 12 9zm0 0c1-4 5-4 5-1.5C17 9 15 9 12 9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
 * Compact headers follow the builder column. Full headers share one width across pages.
 * `compact` (builders) is a slim, non-sticky bar with just the logo and "my gifts"; the full bar
 * (home, my gifts) sticks to the top with a product menu and a call-to-action.
 */
export default function Header({ compact = false, container = "px-4 sm:px-8" }: { compact?: boolean; container?: string }) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [hash, setHash] = useState("");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const sync = () => setHash(location.hash);
    const update = () => refresh(n => n + 1);
    const check = () => requestAnimationFrame(sync);
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("click", check);
    window.addEventListener("gift-seen", update);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("click", check);
      window.removeEventListener("gift-seen", update);
    };
  }, [pathname]);
  const active = (href: string) => href === pathname ? "page" : pathname + hash === href ? "location" : undefined;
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
  }, [revision]);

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
      if (menu && !headerRef.current?.contains(e.target as Node)) setMenu(false);
      if (shop && shopRef.current && !shopRef.current.contains(e.target as Node)) setShop(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (menu) menuButton.current?.focus();
        if (shop) shopRef.current?.querySelector("button")?.focus();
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
        <nav aria-label="บัญชีและของขวัญ" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-semibold">
          <Link href="/my" aria-label="ของขวัญของฉัน" className="relative grid size-11 place-items-center justify-center rounded-full hover:bg-lilac min-[28rem]:w-auto min-[28rem]:px-3">
            <span className="min-[28rem]:hidden"><GiftIcon /></span>
            <span className="hidden min-[28rem]:inline">ของขวัญของฉัน</span>
            <Badge n={unread} />
          </Link>
          <EnglishLink pathname={pathname} />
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
      ref={headerRef}
      className={`sticky top-0 z-[var(--z-header)] w-full border-b transition-[background-color,box-shadow,border-color] duration-200 ${
        pathname === "/" ? "max-md:bg-paper md:backdrop-blur-md" : "backdrop-blur-md"
      } ${
        scrolled || menu ? "border-ink/15 bg-paper/90 shadow-[0_6px_18px_-10px_rgba(59,47,74,0.35)]" : "border-ink/10 bg-paper/95"
      }`}
    >
      <div className="@container mx-auto w-full max-w-6xl px-4 sm:px-8">
        <div className="flex min-h-16 items-center justify-between gap-3 py-2 max-[22rem]:gap-2 @min-[60rem]:min-h-[76px]">
          <Brand compact={false} />

          {/* desktop nav */}
          <nav aria-label="เมนูหลัก" className="hidden shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold @min-[60rem]:flex">
            <div ref={shopRef} className="relative">
              <button
                type="button"
                aria-expanded={shop}
                aria-controls={shop ? "gift-options" : undefined}
                onClick={() => setShop((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 transition-colors hover:bg-lilac aria-expanded:bg-lilac"
              >
                ของขวัญ
                <svg viewBox="0 0 12 12" className={`h-3 w-3 transition ${shop ? "rotate-180" : ""}`} aria-hidden>
                  <path d="M2 4.2 6 8l4-3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {shop && (
                <div id="gift-options" className="sticker-sm absolute left-0 top-full mt-2 grid max-h-[calc(100dvh-5rem)] w-80 grid-cols-2 overflow-y-auto whitespace-normal gap-1 bg-white p-2 pop-in">
                  {PRODUCTS.map((p) => (
                    <Link key={p.href} href={p.href} onClick={close} className="rounded-xl px-3 py-2 font-medium hover:bg-pink">
                      {p.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={active(l.href)} className="rounded-full px-3 py-2.5 transition-colors hover:bg-lilac aria-[current=page]:bg-lilac">
                {l.label}
              </Link>
            ))}
            <span aria-hidden className="mx-2 h-6 w-px bg-ink/20" />
            <Link href="/my" aria-current={pathname === "/my" ? "page" : undefined}
              className="relative inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 transition-colors hover:bg-pink/60 aria-[current=page]:bg-pink/60">
              <GiftIcon />
              ของขวัญของฉัน
              <Badge n={unread} />
            </Link>
            <EnglishLink pathname={pathname} />
            <span className="ml-1"><AccountButton /></span>
            <Link href="/#products" onClick={(e) => startGifts(e, close)} className="btn btn-primary ml-3 min-h-11 px-4 py-2 text-sm">
              เริ่มทำของขวัญ
            </Link>
          </nav>

          {/* mobile: my gifts + hamburger */}
          <div className="flex shrink-0 items-center gap-1.5 @min-[60rem]:hidden max-[22rem]:gap-0.5">
            <EnglishLink pathname={pathname} className="max-[26rem]:hidden" />
            <AccountButton />
            <Link href="/my" aria-label="ของขวัญของฉัน" aria-current={pathname === "/my" ? "page" : undefined} onClick={close} className="relative grid size-11 place-items-center justify-center rounded-full hover:bg-lilac aria-[current=page]:bg-pink/60">
              <GiftIcon />
              <Badge n={unread} />
            </Link>
            <button
              type="button"
              ref={menuButton}
              aria-label={menu ? "ปิดเมนู" : "เปิดเมนู"}
              aria-expanded={menu}
              aria-controls={menu ? "mobile-menu" : undefined}
              onClick={() => setMenu((v) => !v)}
              className="grid size-11 place-items-center rounded-full border-2 border-ink bg-white"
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
          <nav id="mobile-menu" aria-label="เมนูหลัก" className="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain px-1 pt-1 pb-5 @min-[60rem]:hidden">
            <p className="px-1 pb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">เลือกของขวัญ</p>
            <div className="grid grid-cols-2 gap-2">
              {PRODUCTS.map((p) => (
                <Link key={p.href} href={p.href} onClick={close} className="rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-sm font-semibold">
                  {p.label}
                </Link>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-sm font-semibold">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} aria-current={active(l.href)} onClick={close} className="py-1.5 underline decoration-pink-deep decoration-2 underline-offset-4">
                  {l.label}
                </Link>
              ))}
              <a href={enPath(pathname) ?? "/en"} hrefLang="en" lang="en" className="py-1.5 underline decoration-pink-deep decoration-2 underline-offset-4">English</a>
            </div>
            <Link href="/#products" onClick={(e) => startGifts(e, close)} className="btn btn-primary mt-3 w-full">
              เริ่มทำของขวัญ
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
