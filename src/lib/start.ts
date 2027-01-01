import type { Tool } from "./seo/catalog";

/** A ready-made design an editor can open with: /card?start=valentine. Anything else in the address is ignored. */
export type Start = "valentine";
const EDITORS: Record<Start, readonly Tool[]> = { valentine: ["bouquet", "card", "ask"] };

export const readStart = (v: unknown): Start | null => (v === "valentine" ? v : null);

/** The editor's address, with the design when that editor has one. */
export const startHref = (tool: Tool, start: Start | null) => (start && EDITORS[start].includes(tool) ? `/${tool}?start=${start}` : `/${tool}`);

/** How an editor opens with a design without losing work. Keep it outside the component: the draft is loaded again when it changes. */
export interface StartDesign<P> {
  make: () => P;
  /** the editor already shows this design */
  is: (doc: P) => boolean;
  /** nothing of the sender's own in it, so the design may take its place without asking */
  untouched: (doc: P) => boolean;
}
