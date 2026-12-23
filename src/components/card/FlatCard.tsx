"use client";
// The card without 3D, for browsers that cannot draw it: the same pages, lying side by side once it is open.
import { useEffect, useRef } from "react";
import type { CardDoc } from "@/lib/card";
import { drawExtras } from "@/lib/cardRender";
import { useFaces, type Printed } from "./faces";

const WIDE = 640;
function Page({ page, doc, side, className }: { page?: Printed; doc: CardDoc; side: "cover" | "left" | "right"; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!page || !ctx) return;
    ctx.clearRect(0, 0, WIDE, page.canvas.height);
    ctx.drawImage(page.canvas, 0, 0);
    if (side !== "cover") void drawExtras(ctx, doc, side, WIDE);
  }, [page, doc, side]);
  return <canvas ref={ref} width={WIDE} height={Math.round((WIDE * 4) / 3)} aria-hidden className={`h-auto min-w-0 drop-shadow-md ${className}`} />;
}

export default function FlatCard({ doc, open, onToggle, className = "" }: { doc: CardDoc; open: boolean; onToggle: () => void; className?: string }) {
  const faces = useFaces(doc, WIDE, true);
  return (
    <button type="button" onClick={onToggle} aria-label={open ? "ปิดการ์ด" : "เปิดการ์ด"} className={`${className} flex items-center justify-center`}>
      {open
        ? (["left", "right"] as const).map((side) => <Page key={side} page={faces[side]} doc={doc} side={side} className="w-1/2 max-w-[42dvh]" />)
        : <Page page={faces.cover} doc={doc} side="cover" className="max-h-full w-3/4 max-w-[44dvh]" />}
    </button>
  );
}
