import Link from "next/link";
import Phrases from "@/components/Phrases";
import { enPath } from "@/lib/lang";
import type { Path, Tool } from "@/lib/seo/catalog";
import { enPage, enTools } from "@/lib/seo/en";
import { minimumPackage } from "@/lib/packages";
import { toolGuides } from "@/lib/seo/tools";
import type { EnGuide } from "@/lib/seo/en/types";
import Graph from "./Graph";
import { Byline, Compare, Contents, Example, Faq, Glance, H2, Pricing, Sending, Sources, Start, Takeaways, Trail } from "./Parts";
import Shell from "./Shell";

/** One English guide: a gift tool or an occasion. */
export default function Guide({ path, guide, start, related, color }: {
  path: Path; guide: EnGuide; start: readonly Tool[]; related: readonly Path[]; color: string;
}) {
  const { versus } = guide;
  const a = enTools[versus.a].name, b = enTools[versus.b].name;
  const subject = guide.intro.split(" is ")[0].replace(/^An? /, article => article.toLowerCase());
  return (
    <Shell path={path}>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-7">
        <Graph path={path} faq={guide.faq} steps={guide.steps} />
        <Trail path={path} />
        <article className="mt-5 space-y-8">
          <header className={`sticker space-y-4 p-5 sm:p-8 ${color}`}>
            <h1 className="font-display text-3xl font-bold leading-snug text-balance sm:text-4xl"><Phrases>{guide.heading}</Phrases></h1>
            <p className="leading-7">{guide.intro}</p>
            <Start tools={start} />
            <Byline />
          </header>

          <Takeaways items={guide.takeaways} />
          <Contents items={[["what", "What it is"], ["steps", "How to make it"], ["ideas", "Ideas"], ["compare", "Compare"], ["price", "Price"], ["sending", "Sending"], ["faq", "FAQ"]]} />

          <section id="what" className="scroll-mt-20 space-y-3">
            <h2 className={H2}>{`What is ${subject}, and who is it for?`}</h2>
            <p className="leading-7">{guide.who}</p>
            <p className="leading-7">According to <cite className="not-italic"><a className="underline" href={guide.source.url} target="_blank" rel="noopener">{guide.source.name.replace(/:.*/, "")}</a></cite>, {guide.source.fact}. The version on presentmellow keeps that idea and turns it into something you can touch on a screen.</p>
          </section>

          <Glance rows={[
            ["Free to send", start.map(tool => `${enTools[tool].name}: ${minimumPackage(tool) === "starter" ? "yes, with Starter" : "no, it needs Lover or Forever"}`).join(". ")],
            ["Made by", start.some(tool => toolGuides[tool].groupSupport) ? "One person or a group of friends" : "One or two people"],
            ["Sent as", "A link or a QR code, on LINE or in any chat"],
            ["Opens on", "Phones and computers, in the browser"],
          ]} />

          <Example path={path} caption={`An example of the ${start[0] ? enTools[start[0]].name.toLowerCase().replace("3d", "3D").replace("christmas", "Christmas") : "gift"} on presentmellow`} />

          <section id="steps" className="scroll-mt-20 space-y-3">
            <h2 className={H2}>How do you make it in three steps?</h2>
            <p className="leading-7">Everything happens in the browser on a phone or a computer. You do not need design skills, and you can change every detail before you send it.</p>
            <ol className="list-decimal space-y-2 pl-6 leading-7 marker:font-bold">
              {guide.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>

          <section id="ideas" className="scroll-mt-20 space-y-3">
            <h2 className={H2}>Ideas you can use today</h2>
            {guide.ideas.map(([title, text]) => (
              <div key={title} className="space-y-1">
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="leading-7">{text}</p>
              </div>
            ))}
            <h3 className="text-lg font-bold">A sample message to make your own</h3>
            <blockquote className="border-l-4 border-ink/30 pl-4 leading-7 italic">{guide.message}</blockquote>
            <h3 className="text-lg font-bold">A small tip before you send it</h3>
            <p className="leading-7">{guide.tip}</p>
          </section>

          <section id="compare" className="scroll-mt-20 space-y-3">
            <h2 className={H2}>{`${a} vs ${b}: which one is better?`}</h2>
            <p className="leading-7">{`${versus.pick} ${versus.other}`}</p>
            <Compare tools={[versus.a, versus.b]} caption={`${a} compared with ${b}`} />
            <h3 className="text-lg font-bold">Why might it not be the right choice?</h3>
            <p className="leading-7"><strong>Limits:</strong> {guide.limits}</p>
            <p className="leading-7"><strong>Good to know:</strong> everything on this site is digital, so nothing is delivered by post, and the link stops working when its time is over.</p>
          </section>

          <Pricing />
          <Sending />
          <Faq items={guide.faq} />

          <section className="sticker-sm space-y-3 bg-butter/40 p-5">
            <h2 className={H2}>Conclusion: our recommendation</h2>
            <p className="leading-7">{`${guide.verdict} You can design it first and decide about the package later, so it costs nothing to try.`}</p>
            <Start tools={start} />
            <nav aria-label="Related pages" className="flex flex-wrap gap-x-5 text-sm font-semibold">
              {related.map(p => <Link key={p} prefetch={false} href={enPath(p)!} className="inline-flex min-h-11 items-center underline">{enPage(p).name}</Link>)}
            </nav>
          </section>

          <Sources first={guide.source} />
        </article>
      </main>
    </Shell>
  );
}
