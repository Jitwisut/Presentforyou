import Thai from "@/components/Thai";
import Image from "next/image";
import Link from "@/components/FeedbackLink";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import CopyNote from "@/components/seo/CopyNote";
import { Graph } from "@/components/seo/Graph";
import WishGuide from "@/components/seo/WishGuide";
import Phrases from "@/components/Phrases";
import { Byline, Compare, Example, Faq, SiteFooter, Sources, Summary, Trail, WishTips } from "@/components/seo/Content";
import { catalog, wishCategories } from "@/lib/seo/catalog";
import { wishCount, wishes } from "@/lib/seo/wishes";
import { occasionSources } from "@/lib/seo/notes";
import { metadataFor } from "@/lib/seo/site";
import { readStart, startHref } from "@/lib/start";

export const dynamicParams = false;
export const generateStaticParams = () => wishCategories.map(slug => ({ slug }));

async function category(params: PageProps<"/wishes/[slug]">["params"]) {
  const { slug } = await params;
  return wishCategories.find(id => id === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/wishes/[slug]">) {
  return metadataFor(`/wishes/${await category(params)}`);
}

export default async function WishPage({ params }: PageProps<"/wishes/[slug]">) {
  const slug = await category(params);
  const path = `/wishes/${slug}` as const;
  const item = wishes[slug];
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-7">
        <Graph path={path} faq={item.faq} />
        <Trail path={path} />
        <article className="mt-5 space-y-8">
          <header className={`sticker grid items-center gap-5 p-5 sm:grid-cols-[1fr_12rem] sm:p-8 ${item.color}`}>
            <div>
              <h1 className="font-display text-xl font-bold leading-snug min-[360px]:text-2xl sm:text-4xl"><Phrases>{item.heading}</Phrases></h1>
              <p data-speakable className="mt-4 leading-7"><Thai>{item.intro}</Thai></p>
              <div className="mt-3"><Byline path={path} /></div>
            </div>
            <Image
              src={item.image}
              width={200}
              height={200}
              alt={item.alt}
              className="mx-auto size-32 object-contain sm:size-44"
              unoptimized
              fetchPriority="high"
              loading="eager"
            />
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              {item.tools.map((tool, i) => (
                <Link key={tool} prefetch={false} className={i ? "btn btn-ghost" : "btn btn-primary"} href={startHref(tool, readStart(slug))}>
                  นำข้อความไปใส่{catalog[`/${tool}`].name}
                </Link>
              ))}
              <Link prefetch={false} className="btn btn-ghost" href={`/gifts/${item.occasion}`}>
                อ่านไกด์{catalog[`/gifts/${item.occasion}`].name}
              </Link>
            </div>
          </header>

          <Summary rows={[
            ["มีกี่ข้อความ", `${wishCount(slug)} ข้อความ แบ่งเป็น ${item.groups.length} หมวด`],
            ["วิธีใช้", "กดคัดลอก แล้วเปลี่ยนชื่อและเรื่องให้เป็นของคุณสองคน"],
            ...(item.guide ? [["เขียนเองควรมีอะไร", item.guide.short] as const] : []),
            ["ใส่ลงในอะไรได้", item.tools.map(tool => catalog[`/${tool}`].name).join(" · ")],
            ["ค่าใช้จ่าย", "คัดลอกข้อความไปใช้ได้ฟรี"],
          ]} />

          {item.card && (
            <section aria-label="รูปการ์ดสำหรับบันทึก" className="space-y-3 text-center">
              <Example {...item.card} />
              <a className="btn btn-ghost" href={item.card.image} download={`presentmellow-${slug}.jpg`}>บันทึกรูปการ์ด</a>
            </section>
          )}

          {item.next && (
            <section id="next" className="sticker-sm space-y-3 bg-pink/40 p-5">
              <h2 className="font-display text-xl font-bold">{item.next.title}</h2>
              <p className="leading-7">{item.next.text}</p>
              <div className="flex flex-wrap gap-3">
                {item.next.links.map(({ href, label }) => (
                  <Link key={href} prefetch={false} href={href} className="btn btn-ghost text-sm">{label}</Link>
                ))}
              </div>
            </section>
          )}

          {item.groups.length > 1 && (
            <nav id="toc" aria-label="หมวดข้อความในหน้านี้" className="table-of-contents sticker-sm bg-white p-5">
              {item.groups.some(group => group.time) && (
                <>
                  <p className="font-bold">คบกันมานานแค่ไหน?</p>
                  <ul className="mb-3 mt-2 flex flex-wrap gap-2">
                    {item.groups.map((group, i) => group.time && (
                      <li key={group.title}>
                        <a className="flex min-h-11 items-center rounded-full border-2 border-ink px-3.5 text-sm font-bold" href={`#group-${i + 1}`}>{group.time}</a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <ul className="grid gap-x-3 sm:grid-cols-2">
                {item.groups.map((group, i) => !group.time && (
                  <li key={group.title}>
                    <a className="flex min-h-11 items-center font-bold underline" href={`#group-${i + 1}`}>{group.title}</a>
                  </li>
                ))}
                {item.guide && (
                  <li><a className="flex min-h-11 items-center font-bold underline" href="#guide">{item.guide.title}</a></li>
                )}
              </ul>
            </nav>
          )}

          {item.groups.map((group, i) => (
            <section key={group.title} id={`group-${i + 1}`} className="scroll-mt-20 space-y-3">
              <h2 className="font-display text-2xl font-bold">{group.title}</h2>
              {group.advice && (
                <div className="border-l-4 border-ink/20 pl-4">
                  <h3 className="font-bold">{group.advice[0]}</h3>
                  <p className="mt-1 leading-7">{group.advice[1]}</p>
                </div>
              )}
              <div className="grid gap-4">
                {group.items.map(text => (
                  <div key={text} className="sticker-sm bg-white p-5">
                    <CopyNote text={text} />
                  </div>
                ))}
              </div>
              {group.more && (
                <p><Link prefetch={false} href={group.more.href} className="inline-flex min-h-11 items-center font-bold underline">{group.more.label}</Link></p>
              )}
            </section>
          ))}

          {item.guide ? <WishGuide guide={item.guide} /> : <WishTips />}

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-bold">ใส่ข้อความในของขวัญแบบไหนดี?</h2>
            <p className="leading-7">ส่งเป็นข้อความเฉย ๆ ก็ได้ แต่ถ้าอยากให้คนรับได้เล่นด้วย ลองวางข้อความลงในของขวัญ 3D แล้วส่งเป็นลิงก์เดียว</p>
            <Compare tools={item.tools} caption="เปรียบเทียบของขวัญสำหรับใส่ข้อความ" />
          </section>

          <Faq items={item.faq} />
          <Sources ids={[...(item.sources ?? occasionSources[item.occasion]), ...(item.guide?.sources ?? [])]} />

          <section className="sticker-sm bg-butter/40 p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">หมวดคำอวยพรอื่น ๆ</h2>
            <div className="flex flex-wrap gap-3">
              {item.relatedWishes.map(other => (
                <Link key={other} prefetch={false} href={`/wishes/${other}`} className="btn btn-ghost text-sm">
                  {catalog[`/wishes/${other}`].name}
                </Link>
              ))}
              <Link prefetch={false} href="/wishes" className="btn btn-ghost text-sm">ดูคำอวยพรทั้งหมด</Link>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
