import IdeaCard from "@/components/IdeaCard";
import Phrases from "@/components/Phrases";
import Graph from "@/components/seo/en/Graph";
import { Byline, Compare, Contents, Example, Faq, Glance, H2, Pricing, Sending, Sources, Takeaways, Trail } from "@/components/seo/en/Parts";
import Shell from "@/components/seo/en/Shell";
import { enPath } from "@/lib/lang";
import { occasions, type Path } from "@/lib/seo/catalog";
import { enMetadata, enOccasions, enPage } from "@/lib/seo/en";
import { ideas } from "@/lib/seo/ideas";

export const metadata = enMetadata("/gifts");

const FAQ = [
  ["Which online gift is best for a partner?", "For a birthday, choose the 3D cake. For an anniversary or a confession, choose the pop-up love book. For a long-distance partner, choose the talking doll or the plant that you both water."],
  ["Which gifts can I send for free?", "Nine gifts can be sent with the free Starter package: the bouquet, cake, card, photo booth, crochet doll, love book, letter jar, Christmas tree and countdown room."],
  ["Can I send a gift without an address?", "Yes. Every gift is a link or a QR code, so you only need a way to chat with the person. Nothing is sent by post."],
] as const;

export default function EnglishGifts() {
  return (
    <Shell path="/gifts">
      <Graph path="/gifts" faq={FAQ} list={occasions.map(slug => `/gifts/${slug}` as Path)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
        <Trail path="/gifts" />
        <header className="space-y-4">
          <h1 className="font-display text-3xl font-bold leading-snug sm:text-5xl"><Phrases>{enPage("/gifts").heading}</Phrases></h1>
          <p className="max-w-2xl leading-7 text-ink-soft">An online gift is a present that opens from a link instead of a box. These guides cover ten occasions, from birthdays and New Year to apologies and long-distance love, and each one compares two gifts that fit the moment.</p>
          <Byline />
        </header>
        <Takeaways items={["Choose by the moment you want to create, not by the decoration", "Live moments need a time when both of you are free", "Messages from a group work best as a card"]} />
        <Contents items={[["occasions", "Ten occasions"], ["choose", "How to choose"], ["compare", "Compare all gifts"], ["price", "Price"], ["sending", "Sending"], ["faq", "FAQ"]]} />

        <Glance rows={[
          ["Gifts", "11 interactive 3D gifts, and 9 of them can be sent for free"],
          ["Made by", "You alone, or with friends in other places"],
          ["Sent as", "A link or a QR code, on LINE or in any chat"],
          ["Opens on", "Phones and computers, in the browser"],
        ]} />

        <section id="occasions" className="scroll-mt-20 space-y-4">
          <h2 className={H2}>Which occasion are you preparing for?</h2>
          <p className="leading-7">Each guide compares two gifts for the day, gives you a sample message and tells you what the gift cannot do. Pick the one that is closest to your plan, even if the date is different.</p>
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {occasions.map((slug, i) => (
            <li key={slug}>
              <IdeaCard href={enPath(`/gifts/${slug}`)!} image={ideas[slug].image} alt={`${enOccasions[slug].name} illustration`} first={i === 0} color={ideas[slug].color}
                label={enOccasions[slug].name} heading={enOccasions[slug].heading} as="h3" />
            </li>
          ))}
        </ul>
        </section>

        <section id="choose" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>How do you choose the right one?</h2>
          <p className="leading-7">Ask yourself what the person will do when the link opens. Some people love to play, some prefer to read slowly, and some only want to hear a voice they know.</p>
          <h3 className="text-lg font-bold">When you can be online together</h3>
          <p className="leading-7">Choose the birthday cake or the countdown room. Both depend on a shared moment, so you should agree on a time first and join a few minutes early.</p>
          <h3 className="text-lg font-bold">When many people want to join</h3>
          <p className="leading-7">Choose the group card, the bouquet or the photo booth. For example, a team can sign a farewell card during the week, and nobody has to be online at the same time.</p>
          <h3 className="text-lg font-bold">When you live far apart</h3>
          <p className="leading-7">Choose the talking doll if the person misses your voice. On the other hand, the plant for two is better when you both want a reason to meet online every day.</p>
        </section>

        <section className="space-y-3">
          <h2 className={H2}>What should you write with it?</h2>
          <p className="leading-7">Write the way you talk to the person. Each guide has a sample message, and this one comes from the birthday page. Change the name and the memory, and it becomes yours.</p>
          <blockquote className="border-l-4 border-ink/30 pl-4 leading-7 italic">{enOccasions.birthday.message}</blockquote>
        </section>

        <Example path="/gifts" caption="A gift from presentmellow opens in the browser when the person taps the link" />

        <section id="compare" className="scroll-mt-20 space-y-3">
          <h2 className={H2}>Free vs paid: what is the difference between the 11 gifts?</h2>
          <p className="leading-7">Most of the difference is in how the person plays with the gift. Try two or three editors before you decide, because designing and previewing does not cost anything.</p>
          <Compare caption="All 11 gifts on presentmellow" />
          <h3 className="text-lg font-bold">Why do two gifts need a package?</h3>
          <p className="leading-7"><strong>Plant for two:</strong> it takes at least seven days to bloom, and the free link stays open for one hour. <strong>Snow globe:</strong> it is made to be kept and opened again, so it comes with the longer packages.</p>
        </section>

        <Pricing />
        <Sending />
        <Faq items={FAQ} />
        <section className="sticker-sm space-y-3 bg-butter/40 p-5">
          <h2 className={H2}>Conclusion: our recommendation</h2>
          <p className="leading-7">Pick the occasion first, then the moment you want to share, and only then the decoration. A simple gift with one true sentence is better than a beautiful one with a borrowed quote. You can change the design later, but the reason you are sending it should be clear from the start.</p>
        </section>
        <Sources first={{ name: "Wikipedia: Gift", url: "https://en.wikipedia.org/wiki/Gift" }} />
      </main>
    </Shell>
  );
}
