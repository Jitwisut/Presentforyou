import { ANIMAL_BY_ID, FREE_ANIMALS, newDoll, withAnimal, type AnimalId, type DollDoc } from "./doll";
import { autoArrange, emptyBouquet, FLOWER_BY_KIND, type BouquetPayload, type FlowerKind } from "./bouquet";

/** The second gift of Darling and Forever: a doll with a letter or a small bouquet, found after the first gift. */
export type Second = { kind: "doll"; pick: AnimalId; note: string } | { kind: "bouquet"; pick: SecondBouquet; note: string };
export const SECOND_NOTE_MAX = 120;

export const SECOND_BOUQUETS = [
  { id: "love", name: "กุหลาบกับยิปซี", icon: "🌹", kinds: ["rose", "babysbreath"], paper: "#FFE3EA", ribbon: "#F48FB1" },
  { id: "thanks", name: "ลิเซียนทัสกับเดซี่", icon: "🌼", kinds: ["lisianthus", "daisy"], paper: "#E7DEFF", ribbon: "#9F86E8" },
  { id: "cheer", name: "ทานตะวัน", icon: "🌻", kinds: ["sunflower", "daisy"], paper: "#FFF2C6", ribbon: "#FFB86B" },
  { id: "sorry", name: "ทิวลิปกับลาเวนเดอร์", icon: "🌷", kinds: ["tulip", "lavender"], paper: "#DDF3E8", ribbon: "#7FC8A9" },
] as const satisfies readonly { id: string; name: string; icon: string; kinds: readonly [FlowerKind, FlowerKind]; paper: string; ribbon: string }[];
export type SecondBouquet = (typeof SECOND_BOUQUETS)[number]["id"];

/** Already chosen for a sender who picks Darling, so nobody pays for a second gift and sends none. */
export const DEFAULT_SECOND: Second = { kind: "doll", pick: "bear", note: "" };

/** Anyone can write to a draft of their own, so every id is checked against the lists. Unknown = no second gift. */
export function normalizeSecond(v: unknown): Second | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const note = typeof o.note === "string" ? Array.from(o.note).slice(0, SECOND_NOTE_MAX).join("") : "";
  const animal = o.kind === "doll" && FREE_ANIMALS.find((a) => a.id === o.pick);
  if (animal) return { kind: "doll", pick: animal.id, note };
  const bunch = o.kind === "bouquet" && SECOND_BOUQUETS.find((b) => b.id === o.pick);
  return bunch ? { kind: "bouquet", pick: bunch.id, note } : null;
}

export const secondName = (s: Second) =>
  s.kind === "doll" ? `ตุ๊กตา${ANIMAL_BY_ID[s.pick].th}ถือจดหมาย` : `ช่อ${SECOND_BOUQUETS.find((b) => b.id === s.pick)!.name}`;

export function secondDoll(pick: AnimalId): DollDoc {
  return { ...withAnimal(newDoll(), pick), hold: { kind: "letter", color: "#FFF8EE" }, neck: { kind: "bowtie", color: "#FF8FAB" } };
}

export function secondBouquet(pick: SecondBouquet): BouquetPayload {
  const { kinds, paper, ribbon } = SECOND_BOUQUETS.find((b) => b.id === pick)!;
  const base = emptyBouquet();
  const list: FlowerKind[] = [kinds[0], kinds[1], kinds[0], kinds[0], kinds[1], kinds[0], kinds[1], kinds[0], "eucalyptus"];
  return {
    ...base,
    wrap: { ...base.wrap, size: "s", paper, ribbon },
    stems: autoArrange(list.map((kind, i) => {
      const { colors } = FLOWER_BY_KIND[kind];
      return { id: `second-${i}`, kind, color: colors[(i >> 1) % Math.min(2, colors.length)], theta: 0, r: 0, lift: 0, scale: 1 };
    }), base.wrap.style),
  };
}
