import * as T from "three";
import { glow } from "../christmas/glow";
import { heartPoints, starPoints } from "../three/shapes";

type Shape = "" | "star" | "heart" | "petal" | "flake" | "leaf";
/** What falls in the globe, by the number a gift stores. The first three are the snow it always had. */
export const FLAKES: { shape: Shape; count: number; size: number; hues: string[] }[] = [
  { shape: "", count: 240, size: 5, hues: ["#ffffff"] },
  { shape: "", count: 90, size: 5, hues: ["#ffffff"] },
  { shape: "", count: 420, size: 5, hues: ["#ffffff"] },
  { shape: "star", count: 110, size: 13, hues: ["#ffd35e", "#fff0b0"] },
  { shape: "heart", count: 100, size: 13, hues: ["#ff7f9d", "#ffc0d0", "#ff5f7e"] },
  { shape: "petal", count: 120, size: 13, hues: ["#ffc4d8", "#ffe1ea", "#ff9fbf"] },
  { shape: "", count: 260, size: 7, hues: ["#ff7f9d", "#ffd35e", "#7fe0ff", "#9cf0b4", "#c9a8ff"] },
  { shape: "flake", count: 90, size: 17, hues: ["#ffffff", "#d8f2ff"] },
  { shape: "leaf", count: 90, size: 14, hues: ["#ffcf57", "#f7a94a", "#ffe08a"] },
];

const made = new Map<Shape, T.Texture>();
/** White silhouettes for the falling pieces, drawn the first time each is chosen. */
export function flake(shape: Shape) {
  if (!shape) return glow;
  let map = made.get(shape);
  if (map) return map;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.translate(32, 32);
  g.fillStyle = g.strokeStyle = "#fff";
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  if (shape === "star" || shape === "heart") {
    for (const [x, y] of shape === "star" ? starPoints(26) : heartPoints(25)) g.lineTo(x, -y);
    g.closePath();
    g.lineWidth = 4;
    g.stroke();
    g.fill();
  } else if (shape === "petal" || shape === "leaf") {
    g.rotate(0.6);
    g.moveTo(0, 28);
    g.bezierCurveTo(-26, 8, -16, -24, shape === "leaf" ? 0 : -5, -27);
    if (shape === "petal") g.lineTo(0, -19);
    g.lineTo(shape === "leaf" ? 0 : 5, -27);
    g.bezierCurveTo(16, -24, 26, 8, 0, 28);
    g.fill();
  } else {
    g.lineWidth = 4.5;
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.moveTo(0, 0);
      g.lineTo(0, -28);
      g.moveTo(-8, -23);
      g.lineTo(0, -14);
      g.lineTo(8, -23);
    }
    g.stroke();
  }
  made.set(shape, (map = new T.CanvasTexture(canvas)));
  return map;
}
