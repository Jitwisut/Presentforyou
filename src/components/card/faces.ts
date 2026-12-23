"use client";
import { useEffect, useRef, useState } from "react";
import type { TieId } from "@/lib/ask";
import type { CutId, Face } from "@/lib/card";
import { FACE_ASPECT, FACE_KEYS, type CardDoc } from "@/lib/card";
import { loadArt, preloadFace, preloadImages, renderFace } from "@/lib/cardRender";
import { trimFace } from "@/lib/cardCut";
import { shadeFold } from "../three/paperFold";

export type Side = "cover" | "left" | "right" | "back";
export interface Printed { canvas: HTMLCanvasElement; version: number }

const backOf = ({ c1, c2, pattern, tint, skin }: Face): Face => ({
  c1, c2, pattern, ink: [], ...(tint && { tint }), ...(skin && { skin }),
  layers: [{ t: "text", text: "presentmellow", font: "mali", color: "#FFFFFF", x: 50, y: 92, size: 5, w: 80, turn: 0 }],
});

/**
 * Paints the four pages, the cover first: a slow photo inside no longer keeps the whole card waiting.
 * Each page is painted again only when something on that page changed. `flat` also trims them to the paper's edge.
 */
export function useFaces(doc: CardDoc, width: number, flat = false) {
  const [faces, setFaces] = useState<Partial<Record<Side, Printed>>>({});
  const done = useRef<Partial<Record<Side, string>>>({}), run = useRef(0);
  const { cover, left, right } = doc.faces, { tie, cut } = doc;
  useEffect(() => {
    const id = ++run.current;
    void (async () => {
      const all: [Side, Face, TieId | undefined, CutId | undefined][] = [
        ["cover", cover, tie === "washi" || flat ? tie : undefined, flat ? cut : undefined],
        ...FACE_KEYS.slice(1).map((k) => [k, k === "left" ? left : right, undefined, flat ? cut : undefined] as [Side, Face, undefined, CutId | undefined]),
        ...(flat ? [] : [["back", backOf(cover), undefined, undefined] as [Side, Face, undefined, undefined]]),
      ];
      // the rest is fetched while the cover is being painted
      for (const [, f] of all) { void preloadFace(f); void preloadImages(f); }
      for (const [side, f, band, edge] of all) {
        const key = JSON.stringify([f, band, edge, width]);
        if (done.current[side] === key) continue;
        await Promise.all([preloadFace(f), preloadImages(f), band && loadArt()]);
        if (id !== run.current) return;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = Math.round(width * FACE_ASPECT);
        const ctx = canvas.getContext("2d")!, mirror = side === "left" || side === "back";
        renderFace(ctx, width, f);
        if (band) (await loadArt()).drawTie(ctx, band, width, f.c1);
        shadeFold(ctx, canvas.width, canvas.height, mirror ? "right" : "left", side === "left" || side === "right");
        trimFace(ctx, width, edge, mirror);
        done.current[side] = key;
        setFaces((now) => ({ ...now, [side]: { canvas, version: (now[side]?.version ?? 0) + 1 } }));
        // let the page breathe between two pictures
        await new Promise((next) => setTimeout(next));
        if (id !== run.current) return;
      }
    })();
  }, [cover, left, right, tie, cut, width, flat]);
  return faces;
}
