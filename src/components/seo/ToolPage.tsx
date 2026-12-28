import Header from "../Header";
import Phrases from "../Phrases";
import PackagePrice from "@/components/PackagePrice";
import Link from "@/components/FeedbackLink";
import { catalog, heading, plansFor, type Tool } from "@/lib/seo/catalog";
import { toolGuides } from "@/lib/seo/tools";
import { toolNotes } from "@/lib/seo/notes";
import { PACKAGES } from "@/lib/packages";
import { Byline, Compare, Contents, Example, Facts, Faq, SiteFooter, Sources, Trail } from "./Content";
import { Graph } from "./Graph";

export default function ToolPage({ tool, children }: { tool: Tool; children: React.ReactNode }) {
  const path = `/${tool}` as const;
  const { name, image } = catalog[path];
  const guide = toolGuides[tool];
  const note = toolNotes[tool];
  const other = guide.relatedTools[0];
  const otherName = catalog[`/${other}`].name;
  return (
    <>
      <Header compact />
      <main id="main-content" tabIndex={-1} className="min-w-0">
        <h1 className="mx-auto max-w-5xl px-4 py-3 text-center font-display text-lg font-bold text-balance sm:text-2xl"><Phrases>{heading(path)}</Phrases></h1>
        <Graph
          path={path}
          tool={tool}
          faq={guide.faq}
          steps={guide.steps}
          stepsName={guide.stepsTitle}
          featureList={guide.features}
        />
        {children}
        <article className="mx-auto max-w-3xl space-y-8 px-4 py-10">
          <Trail path={path} />
          <header className="space-y-3">
            <h2 className="font-display text-2xl font-bold leading-snug sm:text-3xl">{guide.h1}</h2>
            <p data-speakable className="leading-7 text-ink-soft">{guide.summary}</p>
            <Byline path={path} />
          </header>

          <Facts tools={[tool]} />
          <Contents items={[["steps", "วิธีทำ"], ["price", "ราคา"], ["compare", "เปรียบเทียบ"], ["ideas", "ไอเดีย"], ["pros", "ข้อดีและข้อจำกัด"], ["faq", "คำถามที่พบบ่อย"]]} />

          <section id="steps" className="scroll-mt-20 space-y-3">
            <h2 className="font-display text-xl font-bold">{guide.stepsTitle}</h2>
            <ol className="list-decimal space-y-2 pl-6 leading-7">
              {guide.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </section>

          <Example image={image} alt={note.caption} caption={`ตัวอย่าง: ${note.caption}`} />

          <section className="sticker-sm bg-white p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">{`จุดเด่นของ${name} บน presentmellow`}</h2>
            <ul className="list-disc space-y-2 pl-6 leading-7">
              {guide.features.map(feature => <li key={feature}>{feature}</li>)}
            </ul>
          </section>

          <section id="price" className="scroll-mt-20 space-y-3">
            <h2 className="font-display text-xl font-bold">{`ส่ง${name} ราคาเท่าไร?`}</h2>
            <p className="leading-7">แต่งและดูตัวอย่างฟรี คิดราคาต่อชิ้นเมื่อพร้อมส่ง อายุลิงก์เริ่มนับจากเวลาเปิดที่กำหนด ผู้รับเปิดดูฟรีเสมอ</p>
            <ul className="list-disc space-y-1.5 pl-6">
              {plansFor(tool).map(id => {
                const p = PACKAGES[id];
                return <li key={id}><strong>{`${p.name}:`}</strong> <PackagePrice regular price={p.price} /> · ลิงก์เปิดได้ {p.duration}</li>;
              })}
            </ul>
            {tool === "cake" && (
              <p><Link className="underline font-semibold" href="/cake/showcase">ดูตัวอย่างการแต่งเค้กวันเกิด 3D ในตู้โชว์เค้ก →</Link></p>
            )}
          </section>

          <section id="compare" className="scroll-mt-20 space-y-3">
            <h2 className="font-display text-xl font-bold">{`${name} vs ${otherName} เลือกแบบไหนดี?`}</h2>
            <p className="leading-7">{note.versus}</p>
            <Compare tools={[tool, other]} caption={`เปรียบเทียบ${name}กับ${otherName}`} />
          </section>

          <section id="ideas" className="scroll-mt-20 sticker-sm space-y-4 bg-white p-5">
            <h2 className="font-display text-xl font-bold">{guide.ideasTitle}</h2>
            {guide.ideas.map(idea => (
              <div key={idea.label}>
                <h3 className="font-bold">{idea.label}</h3>
                <p className="leading-7">{idea.text}</p>
              </div>
            ))}
            <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-sm font-semibold">
              {guide.relatedOccasions.map(slug => (
                <Link key={slug} className="underline" href={`/gifts/${slug}`}>
                  {`ดูไอเดีย${catalog[`/gifts/${slug}`].name} →`}
                </Link>
              ))}
              <Link className="underline" href={`/wishes/${guide.relatedWish}`}>
                {`ดู${catalog[`/wishes/${guide.relatedWish}`].name}พร้อมคัดลอก →`}
              </Link>
            </div>
          </section>

          <section id="pros" className="scroll-mt-20 space-y-3">
            <h2 className="font-display text-xl font-bold">{`${name} ดีไหม? ข้อดีและข้อจำกัด`}</h2>
            <h3 className="font-bold">ข้อดี</h3>
            <p className="leading-7">{note.pros}</p>
            <h3 className="font-bold">ข้อจำกัดที่ควรรู้ก่อนส่ง</h3>
            <p className="leading-7">{note.limits}</p>
            <h3 className="font-bold">สรุป</h3>
            <p className="leading-7">{note.verdict}</p>
          </section>

          <Faq items={guide.faq} />
          <Sources ids={note.sources} />

          <section className="sticker-sm bg-butter/40 p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">ของขวัญออนไลน์ 3D แบบอื่นที่แนะนำ</h2>
            <div className="flex flex-wrap gap-3">
              {guide.relatedTools.map(tool => (
                <Link key={tool} prefetch={false} href={`/${tool}`} className="btn btn-ghost text-sm">
                  {`ทำ${catalog[`/${tool}`].name}`}
                </Link>
              ))}
            </div>
          </section>
        </article>
      </main>
      <SiteFooter path={path} />
    </>
  );
}
