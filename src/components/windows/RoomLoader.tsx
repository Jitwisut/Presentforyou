"use client";
import dynamic from "next/dynamic";
import SceneLoading from "../three/SceneLoading";

// the room starts from what this browser remembers, which the server cannot know
const Room = dynamic(() => import("./Room"), { ssr: false, loading: () => <div className="h-dvh"><SceneLoading label="กำลังเปิดห้อง…" /></div> });
export default function RoomLoader({ room }: { room: string }) {
  return <Room key={room} room={room} />;
}
