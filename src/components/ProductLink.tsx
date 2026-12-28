"use client";

import Link from "@/components/FeedbackLink";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const scenes: Record<string, () => Promise<unknown>> = {
  "/bouquet": () => import("./bouquet/BouquetScene"),
  "/cake": () => import("./cake/CakeScene"),
  "/crochet": () => import("./doll/DollScene"),
  "/jar": () => import("./jar/JarScene"),
  "/grow": () => import("./grow/PlantScene"),
  "/snowglobe": () => import("./globe/Scene"),
  "/ask": () => import("./ask/BookScene"),
};

export default function ProductLink({ href, ...props }: {
  href: string; children: ReactNode; className: string; style?: CSSProperties;
}) {
  const timer = useRef<number | undefined>(undefined);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  function warm() {
    cancel();
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!connection?.saveData) void scenes[href]?.().catch(() => {});
  }

  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") timer.current = window.setTimeout(warm, 160);
      }}
      onPointerLeave={cancel}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") warm();
      }}
      onClick={warm}
    />
  );
}
