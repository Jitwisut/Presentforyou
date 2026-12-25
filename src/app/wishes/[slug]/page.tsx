import Thai from "@/components/Thai";
import Image from "next/image";
import Link from "@/components/FeedbackLink";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import CopyNote from "@/components/seo/CopyNote";
import { Graph } from "@/components/seo/Graph";
import { Faq, SiteFooter, Trail } from "@/components/seo/Content";
import { catalog, wishCategories } from "@/lib/seo/catalog";
import { wishes } from "@/lib/seo/wishes";
import { metadataFor } from "@/lib/seo/site";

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
              <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl"><Thai>{item.heading}</Thai></h1>
              <p data-speakable className="mt-4 leading-7"><Thai>{item.intro}</Thai></p>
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
                <Link key={tool} prefetch={false} className={i ? "btn btn-ghost" : "btn btn-primary"} href={`/${tool}`}>
                  นำข้อความไปใส่{catalog[`/${tool}`].name}
                </Link>
              ))}
              <Link prefetch={false} className="btn btn-ghost" href={`/gifts/${item.occasion}`}>
                อ่านไกด์{catalog[`/gifts/${item.occasion}`].name}
              </Link>
            </div>
          </header>

          {item.groups.length > 3 && (
            <nav aria-label="หมวดข้อความในหน้านี้" className="sticker-sm bg-white p-5">
              <ul className="grid gap-x-3 sm:grid-cols-2">
                {item.groups.map((group, i) => (
                  <li key={group.title}>
                    <a className="flex min-h-11 items-center font-bold underline" href={`#group-${i + 1}`}>{group.title}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {item.groups.map((group, i) => (
            <section key={group.title} id={`group-${i + 1}`} className="scroll-mt-20 space-y-3">
              <h2 className="font-display text-2xl font-bold">{group.title}</h2>
              <div className="grid gap-4">
                {group.items.map(text => (
                  <div key={text} className="sticker-sm bg-white p-5">
                    <CopyNote text={text} />
                  </div>
                ))}
              </div>
            </section>
          ))}

          <Faq items={item.faq} />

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
