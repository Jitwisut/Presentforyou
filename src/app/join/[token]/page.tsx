import type { Metadata } from "next";
import GroupJoin from "@/components/GroupJoin";
import { serverSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/join/[token]">): Promise<Metadata> {
  const { token } = await params;
  const { data } = await serverSupabase().rpc("get_group", { p_token: token });
  const type = (data as { type?: string } | null)?.type;
  const copy =
    type === "card" ? ["มาเซ็นการ์ดอวยพรด้วยกัน", "เขียนคำอวยพรสั้น ๆ ลงท้ายการ์ดใบเดียวกัน"]
    : type === "photobooth" ? ["มาถ่ายรูปลงแถบเดียวกันนะ", "เลือกช่องว่างบนแถบรูป แล้วถ่ายรูปของคุณลงไป"]
    : type === "cake" ? ["มาปักเทียนบนเค้กวันเกิดด้วยกัน", "ปักเทียนของคุณ 1 เล่ม พร้อมคำอวยพร เขาจะได้อ่านตอนเป่าเทียน"]
    : type === "crochet" ? ["มาถักตุ๊กตาจิ๋วไปนั่งข้าง ๆ กัน", "เลือกตุ๊กตาตัวเล็กของคุณพร้อมข้อความ ไปนั่งข้างตุ๊กตาตัวหลัก"]
    : ["มาช่วยกันใส่ดอกไม้ในช่อนี้", "เลือกดอกไม้ของคุณหนึ่งดอก พร้อมเขียนข้อความถึงเขา"];
  return {
    title: `${copy[0]} — presentforyou`,
    description: copy[1],
    robots: { index: false },
  };
}

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  return <GroupJoin token={token} />;
}
