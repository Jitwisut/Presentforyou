import { newCake, scatter, TOPPER_BY_ID, type BorderKind, type CakeDoc, type SideKind, type SprinkleKind, type Piping, type TipKind, type Topper, type TopperKind } from "./cake";
import { JAR_COLORS, SOLO, type Seat, type Slip, type Spot, type Whisked } from "./kitchen";

const BORDER: BorderKind[] = ["ruffle", "shell", "star", "bead"];
const SIDE: SideKind[] = ["swag", "hearts", "dots", "spiral"];
const SPRINKLE: SprinkleKind[] = ["confetti", "hearts", "stars", "jimmies"];
/** [lid][shape] */
const TOPPER: TopperKind[][] = [
  ["bow", "butterfly", "macaron"],
  ["heartcookie", "cherry", "strawberry"],
  ["starcookie", "crown", "orange"],
  ["daisy", "rose", "kiwi"],
];

/** cream that was whisked too little stays a drop, too much stands up stiff */
const DOLLOP: Record<Whisked["height"], TipKind> = { low: "bead", good: "rosette", high: "star", over: "star" };

/** The cake made of what was really picked and whisked, right or wrong. Both phones build the same one. */
export function kitchenCake(all: Slip[], bowls: Whisked[]): CakeDoc {
  const picks = (seat: 0 | 1) => all.filter((s) => s.seat === seat);
  const [side, sugar, candle] = picks(0).map((s) => s.got);
  const [cream, sauce, edge] = picks(1).map((s) => s.got);
  const color = (jar: { color: number }) => JAR_COLORS[jar.color];
  const doc = newCake();
  doc.size = "2";
  doc.height = 12;
  doc.flavor = "strawberry";
  doc.frost = { style: "smooth", color: color(cream).hex, color2: color(cream).hex };
  doc.drip = color(sauce).deep;
  doc.border = { top: "none", bottom: BORDER[edge.lid], color: color(edge).deep };
  doc.side = { kind: SIDE[side.lid], color: color(side).deep };
  doc.sprinkles = [{ kind: SPRINKLE[sugar.lid], tier: 0, pts: scatter(30, 0.5, 11 + sugar.face * 7 + sugar.color) }];
  doc.candles = { kind: candle.shape === 0 ? "spiral" : "stick", count: 2, number: "", color: color(candle).deep, spots: [[-0.11, 0], [0.11, 0]] };
  // cream around the edge, six dollops from each bowl in turn; hands that let go apart put them down crooked
  doc.piping = Array.from({ length: bowls.length * 6 }, (_, i) => {
    const bowl = bowls[i % bowls.length], off = bowl.together ? 0 : 1;
    const angle = (i / (bowls.length * 6)) * Math.PI * 2 + off * Math.sin(i * 5) * 0.12, r = 0.82 + off * Math.cos(i * 7) * 0.06;
    return { tip: DOLLOP[bowl.height], color: "#FFF8EE", tier: 0, face: 0 as const, pts: [Math.cos(angle) * r, Math.sin(angle) * r] };
  });
  return doc;
}

export interface Piece { kind: TopperKind; name: string; color?: string; dot: string; big: boolean }
/** The six decorations picked in the last round of stage 1. Both players get the same box of them. */
export function kitchenPieces(all: Slip[]): Piece[] {
  const picks = (seat: Seat) => all.filter((s) => s.seat === seat).slice(SOLO);
  return [...picks(0), ...picks(1)].map(({ got, right }) => {
    const kind = TOPPER[got.lid][got.shape], { th, colors } = TOPPER_BY_ID[kind];
    // nobody asked for this one: it comes out comically large
    return { kind, name: th, color: colors ? JAR_COLORS[got.color].hex : undefined, dot: JAR_COLORS[got.color].hex, big: !right };
  });
}

export const topperId = (seat: Seat, k: number) => `half${seat}-${k}`;
export function placed(pieces: Piece[], spots: (Spot | null)[], seat: Seat): Topper[] {
  return spots.flatMap((spot, k) => (spot && pieces[k]
    ? [{ id: topperId(seat, k), kind: pieces[k].kind, color: pieces[k].color, tier: 0, u: spot[0], v: spot[1], rot: 0, scale: pieces[k].big ? 1.5 : 1 }]
    : []));
}
/** The line of cream between the halves, there only while they are being decorated. */
export const DIVIDER: Piping = { tip: "round", color: "#3B2F4A", tier: 0, face: 0, pts: Array.from({ length: 41 }, (_, i) => [0, -0.74 + i * 0.037]).flat() };
