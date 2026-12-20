import CopyNote from "@/components/seo/CopyNote";
import { minimumPackage, PACKAGES } from "@/lib/packages";
import Image from "next/image";
import Link from "@/components/FeedbackLink";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { Faq, GuideLinks, Trail } from "@/components/seo/Content";
import { catalog, occasions } from "@/lib/seo/catalog";
import { ideas } from "@/lib/seo/ideas";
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
      <main className="mx-auto w-full max-w-4xl px-4 py-7">
        <Graph path={path} faq={idea.faq} />
        <Trail path={path} />
        <article className="mt-5 space-y-8">
          <header className={`sticker grid items-center gap-5 p-5 sm:grid-cols-[1fr_13rem] sm:p-8 ${idea.color}`}>
            <div>
              <h1 className="font-display text-3xl font-bold leading-snug sm:text-4xl">{idea.heading}</h1>
              <p className="mt-4 leading-7">{idea.intro}</p>
            </div>
            <Image src={idea.image} width={224} height={224} alt={idea.alt}
              className="mx-auto size-36 object-contain sm:size-52" unoptimized fetchPriority="high" loading="eager" />
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              {idea.choice.map((tool, i) => (
                <Link key={tool} prefetch={false} className={i ? "btn btn-ghost" : "btn btn-primary"} href={`/${tool}`}>
                  {slug === "group-card" ? (tool === "card" ? "ชวนเพื่อนเซ็นการ์ด" : "ชวนเพื่อนถ่ายรูปร่วมกัน")
                    : slug === "long-distance" ? (tool === "crochet" ? "ทำตุ๊กตาบีบฟังเสียง" : "ทำช่อดอกไม้พร้อมการ์ดเสียง")
                    : slug === "christmas" ? `${catalog[`/${tool}`].name} · ${minimumPackage(tool) === "starter" ? "ส่งฟรี" : "ส่งเริ่มต้น " + PACKAGES[minimumPackage(tool)].price + " บาท"}`
                    : tool === "bouquet" ? "ส่งดอกไม้ออนไลน์" : `เริ่มทำ${catalog[`/${tool}`].name}`}
                </Link>
              ))}
            </div>
          </header>
          <section>
            <h2 className="font-display text-2xl font-bold">เตรียมของขวัญชิ้นนี้อย่างไร?</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-6 marker:font-bold">
              {idea.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>
          <section className="sticker-sm bg-white p-5">
            <h2 className="font-display text-xl font-bold">ตัวอย่างข้อความที่ฝากไปกับของขวัญ</h2>
            <CopyNote text={idea.note} />
          </section>
          <Faq items={idea.faq} />
        </article>
        <GuideLinks />
      </main>
    </>
  );
}
