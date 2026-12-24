import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RoomLoader from "@/components/windows/RoomLoader";
import { ROOM_PATTERN } from "@/lib/kitchen";

export const metadata: Metadata = {
  title: "ชวนมาเล่นด้วยกัน | presentmellow",
  description: "เปิดลิงก์แล้วเข้าห้องได้เลย ต่างคนเห็นคนละครึ่ง ต้องคุยกันถึงจะครบ",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  if (!ROOM_PATTERN.test(room)) notFound();
  return <RoomLoader room={room} />;
}
