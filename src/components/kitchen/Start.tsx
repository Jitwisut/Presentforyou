"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { newRoom } from "@/lib/kitchen";
import { openKitchen } from "@/lib/kitchenStore";

export default function Start() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn btn-primary w-full py-3 text-lg" disabled={busy} aria-busy={busy} onClick={() => {
      setBusy(true);
      const room = newRoom();
      openKitchen(room);
      router.push(`/kitchen/${room}`);
    }}>{busy ? "กำลังเปิดครัว…" : "เปิดครัว"}</button>
  );
}
