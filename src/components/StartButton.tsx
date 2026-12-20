"use client";

import Link from "@/components/FeedbackLink";
import { startGifts } from "@/lib/startGifts";

export default function StartButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return <Link href="/#products" className={className} onClick={(e) => startGifts(e)}>{children}</Link>;
}
