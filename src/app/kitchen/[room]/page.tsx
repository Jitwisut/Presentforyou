import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RoomLoader from "@/components/kitchen/RoomLoader";
import { ROOM_PATTERN } from "@/lib/kitchen";

export const metadata: Metadata = {
  title: "ชวนมาทำเค้กด้วยกัน | presentmellow",
  description: "เปิดลิงก์แล้วเข้าครัวได้เลย คนหนึ่งเห็นสูตร อีกคนหยิบของ",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: PageProps<"/kitchen/[room]">) {
  const { room } = await params;
  if (!ROOM_PATTERN.test(room)) notFound();
  return <RoomLoader room={room} />;
}
