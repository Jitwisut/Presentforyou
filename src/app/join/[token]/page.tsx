import type { Metadata } from "next";
import GroupJoin from "@/components/GroupJoin";
import { serverSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/join/[token]">): Promise<Metadata> {
  const { token } = await params;
  const { data } = await serverSupabase().rpc("get_group", { p_token: token });
  const booth = (data as { type?: string } | null)?.type === "photobooth";
  return {
    title: booth ? "มาถ่ายรูปลงแถบเดียวกันนะ 📸 — presentforyou" : "มาช่วยกันใส่ดอกไม้ในช่อนี้ 💐 — presentforyou",
    description: booth ? "เลือกช่องว่างบนแถบรูป แล้วถ่ายรูปของคุณลงไป" : "เลือกดอกไม้ของคุณหนึ่งดอก พร้อมเขียนข้อความถึงเขา",
    robots: { index: false },
  };
}

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  return <GroupJoin token={token} />;
}
