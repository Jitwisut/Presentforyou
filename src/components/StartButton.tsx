"use client";

import Link from "next/link";
import { startGifts } from "@/lib/startGifts";

export default function StartButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return <Link href="/#products" className={className} onClick={(e) => startGifts(e)}>{children}</Link>;
}
