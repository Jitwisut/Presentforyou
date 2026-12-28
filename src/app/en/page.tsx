import Image from "next/image";
import Link from "next/link";
import { BouquetDoodle } from "@/components/Doodles";
import Phrases from "@/components/Phrases";
import Graph from "@/components/seo/en/Graph";
import { Byline, Compare, Contents, Example, Faq, Glance, H2, Pricing, Sending, Sources, Takeaways } from "@/components/seo/en/Parts";
import Shell from "@/components/seo/en/Shell";
import { enPath } from "@/lib/lang";
import { catalog, occasions, tools, type Path } from "@/lib/seo/catalog";
import { enMetadata, enOccasions, enPage, enTools } from "@/lib/seo/en";

export const metadata = enMetadata("/");

const STEPS = [
  "Choose one of the 11 gifts, such as a bouquet, a birthday cake, a card or a love book.",
  "Add names, photos, your voice and a message, then look at the preview as the other person will see it.",
  "Choose a package and an opening time, and send the link on LINE or show the QR code.",
] as const;

const FAQ = [
  ["Can I send a gift for free?", "Yes. Nine of the 11 gifts can be sent with the free Starter package, and the link stays open for one hour. The snow globe and the plant for two need the Lover or Forever package."],
  ["Does the other person need an app or an account?", "No. The person taps the link in a chat or scans the QR code, and the gift opens in the browser on a phone or a computer."],
  ["Can I change a gift after sending it?", "Yes, until the person opens it. Go to the My gifts page in the same browser or in your account. After it is opened, the message can no longer be changed."],
  ["Can friends help me make one gift?", "Yes. Friends can add flowers to a bouquet, candles to a cake, a message to a card or a photo to a strip. You send them an invite link that is different from the recipient link."],
  ["Is the editor in English?", "Not yet. The guides are in English, but the editor and the gift page still use Thai buttons. You can type your own message in English."],
] as const;

export default function EnglishHome() {
  return (
    <Shell path="/">
      <Graph path="/" faq={FAQ} steps={STEPS} list={tools.map(tool => `/${tool}` as Path)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl space-y-10 px-4 pb-20 sm:px-8">
        <section className="grid items-center gap-8 py-8 md:grid-cols-[1.2fr_1fr] md:py-12">
          <div className="space-y-5">
            <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl"><Phrases>{enPage("/").heading}</Phrases></h1>
            <p className="max-w-xl text-lg leading-8 text-ink-soft">An online 3D gift is a small interactive present that you make yourself and send as a link. Arrange flowers, light birthday candles, sign a card or write a love book, and the other person opens it in a chat.</p>
            <div className="flex flex-wrap gap-3">
              <a href="#products" className="btn btn-primary text-lg">Choose a gift</a>
              <Link href="/en/gifts" className="btn btn-ghost">Ideas by occasion</Link>
            </div>
            <Byline />
          </div>
          <BouquetDoodle className="mx-auto w-56 sm:w-72" />
        </section>

        <Takeaways items={["There are 11 gifts to choose from, and 9 of them can be sent for free", "Friends in different places can build one gift together", "You decide the exact time when the gift opens"]} />
        <Contents items={[["products", "All gifts"], ["what", "What it is"], ["steps", "How it works"], ["compare", "Compare"], ["price", "Price"], ["sending", "Sending"], ["faq", "FAQ"]]} />

        <Glance rows={[
          ["Gifts", "11 interactive 3D gifts, and 9 of them can be sent for free"],
          ["Made by", "You alone, or with friends in other places"],
          ["Sent as", "A link or a QR code, on LINE or in any chat"],
          ["Opens on", "Phones and computers, in the browser"],
        ]} />

        <section id="products" className="scroll-mt-20 space-y-4">
          <h2 className={H2}>What would you like to make?</h2>
          <p className="leading-7">Start with the moment you want to give. Some designs are made for celebrating together, some keep your voice, and others tell a story or grow slowly over a week.</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map(tool => (
              <li key={tool}>
                <Link href={enPath(`/${tool}`)!} prefetch={false} className="sticker flex h-full flex-col gap-2 overflow-hidden bg-white p-3 transition hover:-translate-y-1">
                  <Image src={catalog[`/${tool}`].image} alt={`${enTools[tool].name} example`} width={1000} height={650} unoptimized loading="lazy" className="h-auto w-full rounded-xl" />
                  <span className="px-1 font-display text-lg font-bold">{enTools[tool].name}</span>
                  <span className="px-1 pb-1 text-sm text-ink-soft">{enTools[tool].takeaways[0]}.</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="what" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>What is presentmellow, and who is it for?</h2>
          <p className="leading-7">presentmellow is a website from Thailand for making interactive 3D gifts. It is for people who want to send something personal without knowing an address, waiting for a parcel or learning how to design.</p>
          <h3 className="text-lg font-bold">Why send a digital gift?</h3>
          <p className="leading-7"><strong>In short:</strong> a digital gift arrives in seconds, crosses any border and keeps your own words at the centre. For example, a friend abroad can blow out birthday candles while you sing on a video call.</p>
          <h3 className="text-lg font-bold">What can it not do?</h3>
          <p className="leading-7"><strong>Limits:</strong> on the other hand, nothing is delivered to a door, and the link closes when its time is over. If a person loves real flowers or real cake, you should use this as the card that comes first.</p>
        </section>

        <Example path="/card" caption="A 3D card that friends have signed, opened from a link" />

        <section id="steps" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>How do you send an online gift?</h2>
          <p className="leading-7">Everything happens in the browser. You can try every tool without paying, and you only choose a package when the gift is ready to leave your hands.</p>
          <ol className="list-decimal space-y-2 pl-6 leading-7 marker:font-bold">{STEPS.map(step => <li key={step}>{step}</li>)}</ol>
        </section>

        <section className="space-y-3">
          <h2 className={H2}>Ideas for each occasion</h2>
          <p className="leading-7">Not sure where to begin? Choose the day you are preparing for, and the guide will compare two gifts, suggest a message and tell you about the limits before you start.</p>
          <ul className="grid gap-x-5 sm:grid-cols-2">
            {occasions.map(slug => <li key={slug}><Link prefetch={false} href={enPath(`/gifts/${slug}`)!} className="flex min-h-11 items-center font-bold underline">{enOccasions[slug].heading}</Link></li>)}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className={H2}>What can you write inside?</h2>
          <p className="leading-7">A true detail works better than a famous quote. Every guide has a sample message that you can adapt, such as this one for a friend who is leaving the team.</p>
          <blockquote className="border-l-4 border-ink/30 pl-4 leading-7 italic">{enTools.card.message}</blockquote>
          <p className="leading-7">Keep the names and the small jokes that only the two of you understand. Two or three lines are enough, because the person will also have something to play with on the screen.</p>
        </section>

        <section id="compare" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>Bouquet vs cake vs card: how do the gifts compare?</h2>
          <p className="leading-7">Choose a bouquet for a quick surprise, a cake for a live birthday and a card for many voices. The table shows the main idea of all 11 gifts and the package that each one needs.</p>
          <Compare caption="All 11 gifts on presentmellow" />
        </section>

        <Pricing />
        <Sending />
        <Faq items={FAQ} />

        <section className="sticker-sm space-y-3 bg-butter/40 p-5">
          <h2 className={H2}>Conclusion: where should you start?</h2>
          <p className="leading-7">If you are not sure, start with the bouquet or the card. Both are free to send, easy to finish in a few minutes, and right for almost any person or occasion. If you already know the day you are preparing for, open the guide for that occasion instead, because it compares two gifts for you.</p>
        </section>
        <Sources first={{ name: "Wikipedia: Line (software)", url: "https://en.wikipedia.org/wiki/Line_(software)" }} />
      </main>
    </Shell>
  );
}
