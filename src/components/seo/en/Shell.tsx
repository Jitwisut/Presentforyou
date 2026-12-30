import Link from "next/link";
import { LogoFull, LogoMark, LogoWord } from "@/components/Doodles";
import { enPath } from "@/lib/lang";
import { contact, developer, occasions, tools, type Path } from "@/lib/seo/catalog";
import { enOccasions, enTools } from "@/lib/seo/en";

const LINKS = [
  { href: "/en#products", label: "Gifts" },
  { href: "/en/gifts", label: "Gift ideas" },
  { href: "/en#price", label: "Pricing" },
  { href: "/en/about", label: "About" },
];

/** Header and footer of the English pages. `path` is the Thai page this one belongs to. */
export default function Shell({ path, children }: { path: Path; children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-[var(--z-header)] w-full border-b border-ink/10 bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-8">
          <Link href="/en" aria-label="presentmellow home" className="flex min-w-0 items-center gap-2 rounded-xl outline-offset-4">
            <LogoMark size={36} className="shrink-0" />
            <LogoWord height={19} className="h-auto min-w-0 shrink" />
          </Link>
          <nav aria-label="Main menu" className="flex shrink-0 items-center gap-1 text-sm font-semibold whitespace-nowrap">
            {/* hidden through the wrapper: globals.css gives every link in a nav its own display */}
            <span className="hidden md:contents">
              {LINKS.map(link => (
                <Link key={link.href} href={link.href} className="rounded-full px-3 py-2.5 hover:bg-lilac">{link.label}</Link>
              ))}
            </span>
            <a href={path} hrefLang="th" lang="th" aria-label="เปลี่ยนเป็นภาษาไทย" className="inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-white px-4 font-bold hover:bg-lilac">ไทย</a>
          </nav>
        </div>
      </header>
      {children}
      <footer className="flex flex-col items-center gap-4 border-t-2 border-dashed border-ink/30 px-4 py-6 text-sm text-ink-soft">
        <nav aria-label="All gifts" className="grid grid-cols-2 gap-x-4 underline sm:flex sm:flex-wrap sm:justify-center sm:gap-x-5">
          {tools.map(tool => <Link key={tool} prefetch={false} href={enPath(`/${tool}`)!}>{enTools[tool].name}</Link>)}
        </nav>
        <nav aria-label="Occasions" className="grid grid-cols-2 gap-x-4 underline sm:flex sm:flex-wrap sm:justify-center sm:gap-x-5">
          {occasions.map(slug => <Link key={slug} prefetch={false} href={enPath(`/gifts/${slug}`)!}>{enOccasions[slug].name.replace(/ gifts$/, "")}</Link>)}
        </nav>
        <nav aria-label="More information" className="grid grid-cols-2 gap-x-4 underline sm:flex sm:flex-wrap sm:justify-center sm:gap-x-5">
          <Link href="/en/about">About us</Link>
          <Link href="/en/about#contact">Contact</Link>
          <Link href="/en/about#refund">Refund policy</Link>
          <Link href="/terms">Terms of Service (Thai)</Link>
          <Link href="/privacy">Privacy Policy (Thai)</Link>
          <a href={contact.profiles[0]} target="_blank" rel="noopener">Instagram</a>
          <a href={path} hrefLang="th" lang="th">ภาษาไทย</a>
        </nav>
        <LogoFull width={120} />
        <p>Developer: {developer}</p>
      </footer>
    </>
  );
}
