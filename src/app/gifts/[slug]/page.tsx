import Thai from "@/components/Thai";
import AskDemo from "@/components/ask/AskDemo";
import CopyNote from "@/components/seo/CopyNote";
import WishGuide from "@/components/seo/WishGuide";
import { minimumPackage } from "@/lib/packages";
import Image from "next/image";
import Link from "@/components/FeedbackLink";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import Phrases from "@/components/Phrases";
import { Byline, Compare, Contents, Example, Facts, Faq, Plans, SiteFooter, Sources, Trail } from "@/components/seo/Content";
import { catalog, occasions } from "@/lib/seo/catalog";
import { ideas } from "@/lib/seo/ideas";
import { occasionSources, toolNotes } from "@/lib/seo/notes";
import { wishCount } from "@/lib/seo/wishes";
import { metadataFor } from "@/lib/seo/site";
import { startHref } from "@/lib/start";

export const dynamicParams = false;
export const generateStaticParams = () => occasions.map(slug => ({ slug }));

async function occasion(params: PageProps<"/gifts/[slug]">["params"]) {
  const { slug } = await params;
  return occasions.find(id => id === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/gifts/[slug]">) {
  return metadataFor(`/gifts/${await occasion(params)}`);
}

export default async function Guide({ params }: PageProps<"/gifts/[slug]">) {
  const slug = await occasion(params);
  const path = `/gifts/${slug}` as const;
  const idea = ideas[slug];
  const { name } = catalog[path];
  const [first, second] = idea.choice;
  const firstName = catalog[`/${first}`].name;
  const secondName = catalog[`/${second}`].name;
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-7">
        <Graph
          path={path}
          faq={idea.faq}
          steps={idea.steps}
          stepsName={idea.stepsTitle}
        />
        <Trail path={path} />
        <article className="mt-5 space-y-8">
          <header className={`sticker grid items-center gap-5 p-5 sm:grid-cols-[1fr_13rem] sm:p-8 ${idea.color}`}>
            <div>
              <h1 className="font-display text-xl font-bold leading-snug min-[360px]:text-2xl sm:text-4xl"><Phrases>{idea.heading}</Phrases></h1>
              <p data-speakable className="mt-4 leading-7"><Thai>{idea.intro}</Thai></p>
              <div className="mt-3"><Byline path={path} /></div>
            </div>
            <Image
              src={idea.image}
              width={224}
              height={224}
              alt={idea.alt}
              className="mx-auto size-36 rounded-3xl object-contain sm:size-52"
              unoptimized
              fetchPriority="high"
              loading="eager"
            />
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              {idea.choice.map((tool, i) => (
                <Link key={tool} prefetch={false} className={i ? "btn btn-ghost" : "btn btn-primary"} href={startHref(tool, idea.start ?? null)}>
                  {slug === "group-card"
                    ? (tool === "card" ? "ชวนเพื่อนเซ็นการ์ด" : "ชวนเพื่อนถ่ายรูปร่วมกัน")
                    : slug === "long-distance"
                      ? (tool === "crochet" ? "ทำตุ๊กตาบีบฟังเสียง" : "ปลูกต้นไม้รดน้ำด้วยกัน")
                      : slug === "christmas"
                        ? `${catalog[`/${tool}`].name} · ${minimumPackage(tool) === "starter" ? "ส่งฟรี" : "ส่งด้วย Lover หรือ Forever"}`
                        : tool === "bouquet"
                          ? "ส่งดอกไม้ออนไลน์"
                          : `เริ่มทำ${catalog[`/${tool}`].name}`}
                </Link>
              ))}
            </div>
          </header>

          <Facts tools={idea.choice} />
          <Contents items={[...(idea.designs ? [["designs", "แบบพร้อมใช้"] as const] : []), ...(idea.demo ? [["try", "ลองเล่น"] as const] : []), ...(idea.guide ? [["guide", "เขียนอะไรดี"] as const] : []), ...(idea.picks ? [["picks", "เลือกตามคนรับ"] as const] : []), ["compare", "เปรียบเทียบ"], ["steps", "ขั้นตอน"], ["notes", "ตัวอย่างข้อความ"], ["price", "ราคา"], ["faq", "คำถามที่พบบ่อย"]]} />

          {idea.designs && (
            <section id="designs" className="scroll-mt-20">
              <h2 className="font-display text-2xl font-bold"><Thai>{idea.designs.title}</Thai></h2>
              <p className="mt-2 leading-7"><Thai>{idea.designs.text}</Thai></p>
              <ul className="mt-4 grid gap-4 sm:grid-cols-3">
                {idea.designs.items.map(d => (
                  <li key={d.tool} className="sticker-sm relative flex items-center gap-4 overflow-hidden bg-white p-3 sm:flex-col sm:items-stretch sm:p-4">
                    <Image src={d.image} width={480} height={480} alt={d.alt} unoptimized className="size-28 shrink-0 rounded-2xl object-cover sm:size-auto sm:w-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h3 className="font-display text-lg font-bold"><Thai>{d.name}</Thai></h3>
                      <p className="text-sm leading-6 text-ink-soft"><Thai>{d.text}</Thai></p>
                      <Link prefetch={false} href={startHref(d.tool, idea.start ?? null)} className="mt-auto inline-flex min-h-11 items-center font-bold underline after:absolute after:inset-0">ใช้แบบนี้{" →"}<span className="sr-only"> {d.name}</span></Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {idea.demo && (
            <section id="try" className="sticker scroll-mt-20 space-y-3 bg-butter p-5 sm:p-7">
              <h2 className="font-display text-2xl font-bold">{idea.demo.title}</h2>
              <p className="leading-7">{idea.demo.text}</p>
              <AskDemo />
            </section>
          )}

          {idea.guide && <WishGuide guide={idea.guide} />}

          {idea.picks && (
            <section id="picks" className="scroll-mt-20">
              <h2 className="font-display text-2xl font-bold"><Thai>{idea.picksTitle!}</Thai></h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {idea.picks.map(pick => (
                  <div key={pick.title} className="sticker-sm flex flex-col gap-2 bg-white p-5">
                    <h3 className="font-display text-lg font-bold"><Thai>{pick.title}</Thai></h3>
                    <p className="leading-7 text-ink-soft"><Thai>{pick.text}</Thai></p>
                    <div className="mt-auto flex flex-wrap gap-x-5 pt-1 text-sm font-semibold">
                      {pick.tools.map(tool => (
                        <Link key={tool} prefetch={false} href={startHref(tool, idea.start ?? null)} className="inline-flex min-h-11 items-center underline">
                          ทำ{catalog[`/${tool}`].name} →
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section id="compare" className="scroll-mt-20 space-y-3">
            <h2 className="font-display text-2xl font-bold">{`${firstName} vs ${secondName} แบบไหนเหมาะกว่า?`}</h2>
            <p className="leading-7">ทั้งสองแบบแต่งเองได้และส่งเป็นลิงก์เดียวผ่าน LINE ต่างกันที่สิ่งที่คนรับได้ทำตอนเปิด ลองดูข้อดีและข้อจำกัดก่อนเลือก</p>
            <Compare tools={idea.choice} caption={`เปรียบเทียบ${firstName}กับ${secondName}สำหรับ${name}`} />
            {idea.choice.map(tool => (
              <div key={tool} className="space-y-1">
                <h3 className="font-bold">{catalog[`/${tool}`].name}</h3>
                <p className="leading-7"><strong>ข้อดี:</strong> {toolNotes[tool].pros}</p>
                <p className="leading-7"><strong>ข้อจำกัด:</strong> {toolNotes[tool].limits}</p>
              </div>
            ))}
          </section>

          <Example image={catalog[`/${first}`].image} alt={toolNotes[first].caption} caption={`ตัวอย่าง: ${toolNotes[first].caption}`} />

          <section id="steps" className="scroll-mt-20">
            <h2 className="font-display text-2xl font-bold">{idea.stepsTitle}</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-6 leading-7 marker:font-bold">
              {idea.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>

          <section id="notes" className="scroll-mt-20 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold">ตัวอย่างข้อความที่ฝากไปกับของขวัญ</h2>
              <Link href={`/wishes/${idea.relatedWish}`} className="text-sm font-semibold underline">
                ดู{catalog[`/wishes/${idea.relatedWish}`].name}เพิ่มอีก {wishCount(idea.relatedWish)} แบบ →
              </Link>
            </div>
            <div className="grid gap-4">
              {idea.notes.map(note => (
                <div key={note} className="sticker-sm bg-white p-5">
                  <CopyNote text={note} />
                </div>
              ))}
            </div>
          </section>

          <section id="price" className="scroll-mt-20 space-y-3">
            <h2 className="font-display text-2xl font-bold">ส่งของขวัญออนไลน์แบบนี้ราคาเท่าไร?</h2>
            <p className="leading-7">แต่งและดูตัวอย่างได้ฟรีทุกแบบ เลือกแพ็กเกจเมื่อพร้อมส่ง คิดราคาต่อชิ้น ไม่มีรายเดือน และผู้รับเปิดดูฟรีเสมอ</p>
            <Plans />
          </section>

          <Faq items={idea.faq} />
          <Sources ids={occasionSources[slug]} />

          <section className="sticker-sm bg-butter/40 p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">ไอเดียของขวัญสำหรับโอกาสใกล้เคียง</h2>
            <div className="flex flex-wrap gap-3">
              {idea.relatedOccasions.map(other => (
                <Link key={other} prefetch={false} href={`/gifts/${other}`} className="btn btn-ghost text-sm">
                  {catalog[`/gifts/${other}`].name}
                </Link>
              ))}
              <Link prefetch={false} href="/gifts" className="btn btn-ghost text-sm">ดูไอเดียทั้งหมด</Link>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter path={path} />
    </>
  );
}
