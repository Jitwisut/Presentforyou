import Header from "../Header";
import PackagePrice from "@/components/PackagePrice";
import Link from "@/components/FeedbackLink";
import { catalog, plansFor, type Tool } from "@/lib/seo/catalog";
import { toolGuides } from "@/lib/seo/tools";
import { PACKAGES } from "@/lib/packages";
import { Faq, SiteFooter, Trail } from "./Content";
import { Graph } from "./Graph";

export default function ToolPage({ tool, children }: { tool: Tool; children: React.ReactNode }) {
  const path = `/${tool}` as const;
  const { name } = catalog[path];
  const guide = toolGuides[tool];
  return (
    <>
      <Header compact />
      <main id="main-content" tabIndex={-1} className="min-w-0">
        <h1 className="mx-auto max-w-5xl px-4 py-3 text-center font-display text-xl font-bold text-balance sm:text-2xl">
          {tool === "bouquet" ? "ส่งดอกไม้ออนไลน์ · " : ""}{name}
        </h1>
        <Graph
          path={path}
          tool={tool}
          faq={guide.faq}
          steps={guide.steps}
          stepsName={guide.stepsTitle}
          featureList={guide.features}
        />
        {children}
        <article className="mx-auto max-w-3xl space-y-6 px-4 py-10">
          <Trail path={path} />
          <header className="space-y-3">
            <h2 className="font-display text-2xl font-bold leading-snug sm:text-3xl">{guide.h1}</h2>
            <p data-speakable className="leading-7 text-ink-soft">{guide.summary}</p>
          </header>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold">{guide.stepsTitle}</h2>
            <ol className="list-decimal space-y-2 pl-6 leading-7">
              {guide.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>

          <section className="sticker-sm bg-white p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">จุดเด่นของ{name} บน presentmellow</h2>
            <ul className="list-disc space-y-2 pl-6 leading-7">
              {guide.features.map(feature => <li key={feature}>{feature}</li>)}
            </ul>
            <p className="text-sm text-ink-soft">เหมาะสำหรับ: {guide.bestFor}</p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold">ส่ง{name} ราคาเท่าไร?</h2>
            <p className="leading-7">แต่งและดูตัวอย่างฟรี คิดราคาต่อชิ้นเมื่อพร้อมส่ง อายุลิงก์เริ่มนับจากเวลาเปิดที่กำหนด ผู้รับเปิดดูฟรีเสมอ</p>
            <ul className="list-disc space-y-1.5 pl-6">
              {plansFor(tool).map(id => {
                const p = PACKAGES[id];
                return <li key={id}><strong>{p.name}</strong> <PackagePrice regular price={p.price} /> · ลิงก์เปิดได้ {p.duration}</li>;
              })}
            </ul>
            {tool === "cake" && (
              <p><Link className="underline font-semibold" href="/cake/showcase">ดูตัวอย่างการแต่งเค้กวันเกิด 3D ในตู้โชว์เค้ก →</Link></p>
            )}
          </section>

          <section className="sticker-sm space-y-3 bg-white p-5">
            <h2 className="font-display text-xl font-bold">{guide.ideasTitle}</h2>
            {guide.ideas.map(idea => (
              <p key={idea.label} className="leading-7">
                <strong>{idea.label}:</strong> {idea.text}
              </p>
            ))}
            <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-sm font-semibold">
              {guide.relatedOccasions.map(slug => (
                <Link key={slug} className="underline" href={`/gifts/${slug}`}>
                  ดูไอเดีย{catalog[`/gifts/${slug}`].name} →
                </Link>
              ))}
              <Link className="underline" href={`/wishes/${guide.relatedWish}`}>
                ดู{catalog[`/wishes/${guide.relatedWish}`].name}พร้อมคัดลอก →
              </Link>
            </div>
          </section>

          <Faq items={guide.faq} />

          <section className="sticker-sm bg-butter/40 p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">ของขวัญออนไลน์ 3D แบบอื่นที่แนะนำ</h2>
            <div className="flex flex-wrap gap-3">
              {guide.relatedTools.map(other => (
                <Link key={other} prefetch={false} href={`/${other}`} className="btn btn-ghost text-sm">
                  ทำ{catalog[`/${other}`].name}
                </Link>
              ))}
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
