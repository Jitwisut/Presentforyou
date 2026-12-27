import Thai from "@/components/Thai";
import CopyNote from "@/components/seo/CopyNote";
import { minimumPackage } from "@/lib/packages";
import Image from "next/image";
import Link from "@/components/FeedbackLink";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { Faq, SiteFooter, Trail } from "@/components/seo/Content";
import { catalog, occasions } from "@/lib/seo/catalog";
import { ideas } from "@/lib/seo/ideas";
import { wishCount } from "@/lib/seo/wishes";
import { metadataFor } from "@/lib/seo/site";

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
              <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl"><Thai>{idea.heading}</Thai></h1>
              <p data-speakable className="mt-4 leading-7"><Thai>{idea.intro}</Thai></p>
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
                <Link key={tool} prefetch={false} className={i ? "btn btn-ghost" : "btn btn-primary"} href={`/${tool}`}>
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

          {idea.picks && (
            <section>
              <h2 className="font-display text-2xl font-bold"><Thai>{idea.picksTitle!}</Thai></h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {idea.picks.map(pick => (
                  <div key={pick.title} className="sticker-sm flex flex-col gap-2 bg-white p-5">
                    <h3 className="font-display text-lg font-bold"><Thai>{pick.title}</Thai></h3>
                    <p className="leading-7 text-ink-soft"><Thai>{pick.text}</Thai></p>
                    <div className="mt-auto flex flex-wrap gap-x-5 pt-1 text-sm font-semibold">
                      {pick.tools.map(tool => (
                        <Link key={tool} prefetch={false} href={`/${tool}`} className="inline-flex min-h-11 items-center underline">
                          ทำ{catalog[`/${tool}`].name} →
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="font-display text-2xl font-bold">{idea.stepsTitle}</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-6 leading-7 marker:font-bold">
              {idea.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>

          <section className="space-y-4">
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

          <Faq items={idea.faq} />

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
      <SiteFooter />
    </>
  );
}
