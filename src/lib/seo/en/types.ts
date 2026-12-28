import type { Occasion, Tool } from "../catalog";

export interface EnGuide {
  /** Short name for menus, cards and breadcrumbs. */
  name: string;
  /** The H1. The page title is this plus the brand. */
  heading: string;
  description: string;
  /** Opens with a definition, so it can be quoted on its own. */
  intro: string;
  takeaways: readonly [string, string, string];
  steps: readonly [string, string, string];
  who: string;
  ideas: readonly (readonly [title: string, text: string])[];
  /** A short message the reader can adapt. */
  message: string;
  /** What it is compared with, when to choose it, and when to choose the other one. */
  versus: { a: Tool; b: Tool; pick: string; other: string };
  limits: string;
  tip: string;
  faq: readonly (readonly [string, string])[];
  verdict: string;
  source: { name: string; url: string; fact: string };
}
export type ToolGuides = Record<Tool, EnGuide>;
export type OccasionGuides = Record<Occasion, EnGuide>;
