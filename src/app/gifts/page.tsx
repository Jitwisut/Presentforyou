import Image from "next/image";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { GuideLinks, Plans, Trail } from "@/components/seo/Content";
import { occasions } from "@/lib/seo/catalog";
import { ideas } from "@/lib/seo/ideas";
import { metadataFor } from "@/lib/seo/site";

export const metadata = metadataFor("/gifts");

export default function Gifts() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Graph path="/gifts" />
        <Trail path="/gifts" />
        <h1 className="mt-5 font-display text-3xl font-bold sm:text-5xl">ไอเดียของขวัญออนไลน์</h1>
        <p className="mt-4 max-w-2xl">อยากให้คนรับได้ทำอะไรตอนเปิดลิงก์? ลองเลือกจากกิจกรรมที่เขาชอบ ตั้งแต่เป่าเทียน ฟังเสียง ไปจนถึงเปิดอ่านคำอวยพรจากเพื่อนทั้งกลุ่ม</p>
        <ul className="my-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {occasions.map((slug, i) => {
            const idea = ideas[slug];
            return (
              <li key={slug}>
                <Link href={`/gifts/${slug}`} className={`sticker flex h-full flex-col p-5 ${idea.color}`}>
                  <Image src={idea.image} alt={idea.alt} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} width={144} height={144} className="mx-auto mb-4 size-36 object-contain" unoptimized />
                  <h2 className="font-display text-xl font-bold">{idea.heading}</h2>
                </Link>
              </li>
            );
          })}
        </ul>
        <h2 className="mb-3 font-display text-2xl font-bold">อยากให้เปิดของขวัญได้นานแค่ไหน?</h2>
        <p className="mb-4">นัดเปิดพร้อมกันภายในหนึ่งชั่วโมงใช้ Starter ได้สำหรับของขวัญพื้นฐาน ยกเว้นลูกแก้วหิมะและต้นไม้ที่โตทุกวัน หากอยากให้กลับมาเปิดซ้ำในวันอื่น เลือกแพ็กเกจตามระยะเวลาที่ต้องการ</p>
        <Plans />
        <GuideLinks />
      </main>
    </>
  );
}
