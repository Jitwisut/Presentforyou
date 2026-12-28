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
  const cancel = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => cancel, []);
  const warmed = useRef(false);
  function warm() {
    cancel();
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData || warmed.current || !scenes[href]) return;
    warmed.current = true;
    void scenes[href]().catch(() => { warmed.current = false; });
  }

  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      // Scrolling a tile under a stationary cursor also fires pointerenter.
      // Warm a 3D builder only after intentional mouse movement and a dwell.
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || warmed.current || timer.current !== undefined || !scenes[href]) return;
        const y = window.scrollY;
        timer.current = window.setTimeout(() => {
          if (y === window.scrollY) warm();
          else cancel();
        }, 280);
      }}
      onPointerLeave={cancel}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") warm();
      }}
      onClick={warm}
    />
  );
}
