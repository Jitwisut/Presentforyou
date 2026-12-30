import Link from "next/link";
import Phrases from "@/components/Phrases";
import Graph from "@/components/seo/en/Graph";
import { Byline, Compare, Contents, Example, Faq, Glance, H2, Pricing, Sending, Sources, Takeaways, Trail } from "@/components/seo/en/Parts";
import Shell from "@/components/seo/en/Shell";
import { contact, developer } from "@/lib/seo/catalog";
import { refund, refundModified } from "@/lib/seo/refund";
import { enMetadata, enPage } from "@/lib/seo/en";

export const metadata = enMetadata("/about");

const FAQ = [
  ["Does presentmellow deliver real flowers or cakes?", "No. Every gift is digital and opens on a screen. Nothing is delivered by post or by a courier, and you never have to give an address."],
  ["How can I contact presentmellow?", "Write to presentmellow@gmail.com about a payment or a problem with a gift, or follow @presentmellow on Instagram for news about new gifts."],
  ["Are my gifts private?", "A gift is opened with its own link, and gift pages are kept out of search engines. Anyone who has the link can open it, so share it only with the right person."],
] as const;

export default function EnglishAbout() {
  return (
    <Shell path="/about">
      <Graph path="/about" faq={FAQ} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">
        <Trail path="/about" />
        <header className="space-y-4">
          <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl"><Phrases>{enPage("/about").heading}</Phrases></h1>
          <p className="leading-7">presentmellow is a website from Thailand for making interactive 3D gifts. You design the gift on your own screen, add photos, words or your voice, and send it as a link or a QR code on LINE.</p>
          <Byline />
        </header>
        <Takeaways items={["There are 11 interactive gifts, and 9 can be sent for free", "Every gift is digital, with no post and no address", "You pay once per gift, with no monthly plan"]} />
        <Contents items={[["who", "Who we are"], ["how", "How it works"], ["compare", "All gifts"], ["price", "Price"], ["refund", "Refunds"], ["contact", "Contact"], ["faq", "FAQ"]]} />

        <Glance rows={[
          ["Gifts", "11 interactive 3D gifts, and 9 of them can be sent for free"],
          ["Made by", "You alone, or with friends in other places"],
          ["Sent as", "A link or a QR code, on LINE or in any chat"],
          ["Opens on", "Phones and computers, in the browser"],
        ]} />

        <section id="who" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>Who is behind presentmellow?</h2>
          <p className="leading-7">Our team ({developer}) builds the 11 design tools, looks after the content on this website, and answers questions by email. The guides explain the limits of each design as well as the good parts.</p>
          <h3 className="text-lg font-bold">Why did we make them interactive?</h3>
          <p className="leading-7">A picture is easy to scroll past. When a person has to blow, shake, squeeze or water something, they stop for a moment, and the message you wrote gets their full attention.</p>
          <h3 className="text-lg font-bold">What do we not do?</h3>
          <p className="leading-7">We do not deliver flowers, cakes or parcels. On the other hand, a link can reach another country in seconds, which a parcel cannot.</p>
        </section>

        <Example path="/about" caption="A gift from presentmellow, ready to be opened from a link" />

        <section id="how" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>How does it work?</h2>
          <p className="leading-7">Choose a design, make it yours and send the link. For example, you can arrange a bouquet in the morning, set it to open at eight in the evening, and send it before lunch.</p>
          <ol className="list-decimal space-y-2 pl-6 leading-7 marker:font-bold">
            <li>Create it and look at the preview for free.</li>
            <li>Choose a package and an opening time.</li>
            <li>Send the link, and see when it has been opened.</li>
          </ol>
        </section>

        <section id="compare" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>What are the 11 gifts, free vs paid?</h2>
          <p className="leading-7">Nine of them can be sent with the free package. The snow globe and the plant for two are made to be opened over a longer time, so they need Lover or Forever.</p>
          <Compare caption="All 11 gifts on presentmellow" />
        </section>

        <Pricing />
        <section id="refund" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>What is the refund policy?</h2>
          <ol className="list-decimal space-y-2 pl-6 leading-7 marker:font-bold">
            {refund.en.map(item => <li key={item}>{item}</li>)}
          </ol>
          <p className="leading-7">To ask for a refund, email <a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a> with your slip, and use the order number shown at checkout as the reference number.</p>
          <p className="text-sm text-ink-soft">Updated <time dateTime={refundModified}>December 30, 2026</time> · <Link className="underline" href="/terms#refund" hrefLang="th">Thai version</Link></p>
        </section>
        <Sending />

        <section id="contact" className="sticker-sm scroll-mt-20 space-y-3 bg-butter/60 p-5">
          <h2 className={H2}>How can you contact us?</h2>
          <p className="leading-7">If something goes wrong with a payment or a gift, send us the order number and the time of the transfer. You should not include passwords or private gift links in the first email. For a refund, attach your slip as the <a className="underline" href="#refund">refund policy</a> explains.</p>
          <ul className="space-y-1">
            <li><strong>Email:</strong> <a className="font-semibold underline" href={`mailto:${contact.email}`}>{contact.email}</a></li>
            <li><strong>Instagram:</strong> <a className="font-semibold underline" href={contact.profiles[0]} target="_blank" rel="noopener">@presentmellow</a></li>
          </ul>
        </section>

        <Faq items={FAQ} />
        <section className="space-y-3">
          <h2 className={H2}>Conclusion: is it right for you?</h2>
          <p className="leading-7">Try presentmellow if you want to give someone your own words in a playful way. If you need something they can hold, choose a real gift and use ours as the card. Designing is free, so you can look at the preview before you decide.</p>
        </section>
        <Sources />
      </main>
    </Shell>
  );
}
