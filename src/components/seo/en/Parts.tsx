import Image from "next/image";
import Link from "next/link";
import DataTable from "@/components/DataTable";
import PackagePrice from "@/components/PackagePrice";
import { enPath } from "@/lib/lang";
import { minimumPackage, PACKAGES, PACKAGE_IDS } from "@/lib/packages";
import { catalog, tools, type Path, type Tool } from "@/lib/seo/catalog";
import { enModified, enPage, enTools } from "@/lib/seo/en";
import { toolGuides } from "@/lib/seo/tools";

export type Pairs = readonly (readonly [string, string])[];
export const H2 = "font-display text-2xl font-bold";
export const DURATION = { starter: "1 hour", lover: "15 days", darling: "30 days", forever: "1 year" } as const;

export function Trail({ path }: { path: Path }) {
  const parents: Path[] = path.startsWith("/gifts/") ? ["/", "/gifts"] : ["/"];
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        {parents.map(p => <li key={p}><Link href={enPath(p)!} className="underline">{enPage(p).name}</Link> <span aria-hidden> /</span></li>)}
        <li><span aria-current="page">{enPage(path).name}</span></li>
      </ol>
    </nav>
  );
}

export function Byline() {
  return (
    <div className="text-sm text-ink-soft">
      By <Link href="/en/about" rel="author" className="author underline">presentmellow team</Link>
      {" · Updated "}<time dateTime={enModified}>December 30, 2026</time>
    </div>
  );
}

export function Contents({ items }: { items: Pairs }) {
  return (
    <nav id="toc" aria-label="Table of contents" className="table-of-contents">
      <ul className="flex flex-wrap gap-2 text-sm">
        {items.map(([id, label]) => <li key={id}><a href={`#${id}`} className="chip">{label}</a></li>)}
      </ul>
    </nav>
  );
}

export function Takeaways({ items }: { items: readonly string[] }) {
  return (
    <section id="summary" className="sticker-sm space-y-3 bg-butter/40 p-5">
      <h2 className={H2}>Key takeaways</h2>
      <ul className="list-disc space-y-1 pl-6 leading-7">
        {items.map(item => <li key={item}>{item}.</li>)}
        <li>The person who receives it pays nothing, installs nothing and does not need an account.</li>
        <li>It arrives as a link or a QR code, so you never have to ask for an address.</li>
      </ul>
    </section>
  );
}

/** Short facts as term and value. */
export function Glance({ rows }: { rows: Pairs }) {
  return (
    <section className="sticker-sm space-y-3 bg-white p-5">
      <h2 className="font-display text-xl font-bold">At a glance</h2>
      <dl className="grid gap-x-5 gap-y-2 leading-7 sm:grid-cols-[9rem_1fr]">
        {rows.map(([term, text]) => (
          <div key={term} className="sm:contents"><dt className="font-bold">{term}</dt><dd>{text}.</dd></div>
        ))}
      </dl>
      <div className="text-sm text-ink-soft">The free link stays open for one hour, Lover for 15 days, Darling for 30 days and Forever for one year. The time starts at the opening hour, so a surprise that is scheduled for tomorrow loses nothing today.</div>
    </section>
  );
}

/** Says what the visitor will meet after the button, because the editors are not translated yet. */
export function Start({ tools: list }: { tools: readonly Tool[] }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        {list.map((tool, i) => (
          <Link key={tool} prefetch={false} href={`/${tool}`} hrefLang="th" className={`btn ${i ? "btn-ghost" : "btn-primary"}`}>Create your {enTools[tool].name.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()).replace(/^online /, "")}</Link>
        ))}
      </div>
      <div className="text-sm text-ink-soft">The editor and the gift page are in Thai for now. You can write your message in English.</div>
    </div>
  );
}

export function Example({ path, caption }: { path: Path; caption: string }) {
  return (
    <figure className="space-y-2">
      <Image src={catalog[path].image} alt={`${enPage(path).name} made on presentmellow`} width={1000} height={650} unoptimized loading="lazy" className="sticker-sm h-auto w-full" />
      <figcaption className="text-center text-sm text-ink-soft">{caption}</figcaption>
    </figure>
  );
}

const sendWith = (tool: Tool) => (minimumPackage(tool) === "starter" ? "Starter (free)" : "Lover or higher");

export function Compare({ tools: list = tools, caption }: { tools?: readonly Tool[]; caption: string }) {
  return (
    <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
      <DataTable
        caption={caption}
        captionHidden
        roomy
        headClass="bg-butter"
        columns={[{ label: "Gift" }, { label: "Main idea" }, { label: "Made by" }, { label: "Send with" }]}
        rows={list.map(tool => ({
          key: tool,
          cells: [
            <Link key="name" prefetch={false} href={enPath(`/${tool}`)!} className="underline">{enTools[tool].name}</Link>,
            enTools[tool].takeaways[0],
            toolGuides[tool].groupSupport ? "You or a group" : "One or two people",
            sendWith(tool),
          ],
        }))}
      />
    </div>
  );
}

export function Pricing() {
  return (
    <section id="price" className="scroll-mt-20 space-y-3">
      <h2 className={H2}>How much does it cost to send?</h2>
      <p className="leading-7">Designing and previewing are always free. You choose a package only when you are ready to send, you pay once for each item, and there is no monthly plan.</p>
      <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
        <DataTable
          caption="Price of each package and how long the link stays open"
          captionHidden
          roomy
          headClass="bg-butter"
          columns={[{ label: "Package" }, { label: "Price" }, { label: "Link stays open" }, { label: "Gifts you can send" }]}
          rows={PACKAGE_IDS.map(id => ({
            key: id,
            cells: [
              PACKAGES[id].name,
              <PackagePrice key="price" en price={PACKAGES[id].price} />,
              DURATION[id],
              id === "starter" ? "9 of 11, without the snow globe and the plant" : id === "darling" ? "10 of 11, without the countdown room" : "All 11",
            ],
          }))}
        />
      </div>
      <p className="leading-7">The time starts at the opening hour you set, not when you create it. You can also upgrade after sending, up to seven days after the link ends, and the link stays the same. Read the <Link className="underline" href="/en/about#refund">refund policy</Link> before you pay.</p>
    </section>
  );
}

const CHROME = "https://support.google.com/chrome/answer/2693767?hl=en";
const LINE = "https://help.line.me/line/?lang=en";

export function Sending() {
  return (
    <section id="sending" className="scroll-mt-20 space-y-3">
      <h2 className={H2}>How do you send it on LINE?</h2>
      <p className="leading-7">LINE is a messaging app, and what you send is a normal web link. Copy the recipient link and paste it into a chat, and it opens in the browser. It also works in any other chat, or as a QR code on paper.</p>
      <h3 className="font-bold">When is the best time to open it?</h3>
      <p className="leading-7">You decide the date and the hour before sending. Anyone who opens the link early sees a countdown, so you can share it in advance and still keep the surprise.</p>
      <h3 className="font-bold">What about the camera and the microphone?</h3>
      <p className="leading-7">Some designs listen to a breath, record a voice or take a photo. The browser asks for permission first, and according to <cite className="not-italic"><a className="underline" href={CHROME} target="_blank" rel="noopener">Google Chrome Help</a></cite> you can change that choice later in the site settings.</p>
    </section>
  );
}

export function Faq({ items }: { items: Pairs }) {
  return (
    <section id="faq" className="scroll-mt-20 space-y-3">
      <h2 className={H2}>Frequently asked questions</h2>
      {items.map(([q, a]) => (
        <details key={q} className="sticker-sm group bg-white">
          <summary className="list-none gap-2 px-4 py-3 font-bold sm:px-5">
            <span aria-hidden className="shrink-0 transition group-open:rotate-45">+</span>
            <h3>{q}</h3>
          </summary>
          <p className="px-4 pb-4 leading-7 text-ink-soft sm:px-5">{a}</p>
        </details>
      ))}
    </section>
  );
}

export function Sources({ first }: { first?: { name: string; url: string } }) {
  const list = [
    ...(first ? [first] : []),
    { name: "LINE Help Center", url: LINE },
    { name: "Google Chrome Help: use your camera and microphone", url: CHROME },
    { name: "Apple iPhone User Guide: control access to hardware features", url: "https://support.apple.com/guide/iphone/iph168c4bbd5/ios" },
  ];
  return (
    <section id="sources" className="space-y-2 text-sm">
      <h2 className="font-display text-lg font-bold">Sources and further reading</h2>
      <ul className="list-disc space-y-1 pl-6">
        {list.map(({ name, url }) => <li key={url}><cite className="not-italic"><a className="underline" href={url} target="_blank" rel="noopener">{name}</a></cite></li>)}
      </ul>
    </section>
  );
}
