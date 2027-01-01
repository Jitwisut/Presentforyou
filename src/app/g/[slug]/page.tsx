import type { Metadata } from "next";
import { peekGift } from "@/lib/supabase-server";
import GiftView from "@/components/GiftView";
import { heroPath } from "@/lib/lineFlex";
import { giftCoverUrl } from "@/lib/lineCoverServer";
import { href } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/g/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const peek = await peekGift(slug);
  if (peek === "unavailable") return { title: "เปิดของขวัญไม่ได้ — presentmellow", robots: { index: false } };
  const from = peek?.sender_name ? `จาก ${peek.sender_name}` : "";
  const to = peek?.recipient_name ? `ถึง ${peek.recipient_name} ` : "";
  return {
    title: peek?.type === "countdown" ? `${peek.sender_name || "เพื่อน"} ชวนมานับถอยหลังด้วยกัน` : `${peek?.type === "card" ? "มีการ์ดอวยพรมาส่ง" : peek?.type === "grow" ? "มีต้นไม้ให้ช่วยกันดูแล" : peek?.type === "jar" ? "มีขวดโหลจดหมายมาส่ง" : peek?.type === "snowglobe" ? "มีลูกแก้วหิมะมาส่ง" : peek?.type === "christmas" ? "มีต้นคริสต์มาสมาส่ง" : peek?.type === "cake" ? "มีเค้กมาส่ง" : peek?.type === "photobooth" ? "มีแถบรูปมาให้" : peek?.type === "crochet" ? "มีตุ๊กตาถักมาให้" : peek?.type === "ask" ? "มีหนังสือเล่มเล็กมาให้" : "มีของขวัญมาให้"} ${to}${from}`.trim(),
    description: peek?.type === "countdown" ? "เข้าห้องรอแล้วดูพลุพร้อมกัน — presentmellow" : "แตะเพื่อเปิดของขวัญ — presentmellow",
    // the same picture as the LINE card, so a plain link pasted into a chat previews nicely too
    openGraph: { images: [{ url: (peek && (await giftCoverUrl(slug, peek))) || href(heroPath(peek?.type ?? "")), width: 1000, height: 650 }] },
    robots: { index: false },
  };
}

export default async function GiftPage({ params }: PageProps<"/g/[slug]">) {
  const { slug } = await params;
  // peek only: does not mark the gift as opened (LINE/Facebook link previews hit this route too)
  const peek = await peekGift(slug);
  return <GiftView slug={slug} peek={peek} />;
}
