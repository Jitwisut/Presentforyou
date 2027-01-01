import type { Metadata } from "next";
import { enPath } from "@/lib/lang";
import { brand, catalog, occasions, tools, type Occasion, type Path, type Tool } from "../catalog";
import { href, largeImages } from "../site";
import { enOccasions } from "./occasions";
import { enTools } from "./tools";

interface EnPage { path: Path; name: string; heading: string; description: string }

const main: EnPage[] = [
  {
    path: "/", name: "Home", heading: "Send Online 3D Gifts on LINE",
    description: "Make an online 3D gift and send it as a link on LINE. Build a bouquet, a cake with candles to blow out, a card or a love book. Free to design, no app needed.",
  },
  {
    path: "/gifts", name: "Gift ideas", heading: "Online Gift Ideas for Every Occasion",
    description: "Compare 11 online 3D gifts and find the right one for a birthday, anniversary, New Year, apology, graduation or long-distance love, with honest pros and limits.",
  },
  {
    path: "/about", name: "About", heading: "About presentmellow, 3D Gifts from Thailand",
    description: "Learn what presentmellow is, who makes it, how the 11 interactive 3D gifts work, what each package includes, and how to contact the team by email or Instagram.",
  },
];

/** Every English page, in the order of the sitemap. */
export const enPages: EnPage[] = [
  main[0],
  ...tools.map(tool => ({ path: `/${tool}` as Path, ...pick(enTools[tool]) })),
  main[1],
  ...occasions.map(slug => ({ path: `/gifts/${slug}` as Path, ...pick(enOccasions[slug]) })),
  main[2],
];

function pick({ name, heading, description }: { name: string; heading: string; description: string }) {
  return { name, heading, description };
}

export const enPage = (path: Path) => enPages.find(page => page.path === path)!;
export const enUrl = (path: Path) => href(enPath(path)!);
export const enTitle = (path: Path) => (path === "/about" ? enPage(path).heading : `${enPage(path).heading} | ${brand}`);
export const enModified = "2027-01-01";

export function enMetadata(path: Path): Metadata {
  const { name, description } = enPage(path);
  const title = enTitle(path);
  const url = enUrl(path);
  const images = [{ url: href(catalog[path].image), width: 1000, height: 650, alt: `${name} on ${brand}` }];
  return {
    title,
    description,
    alternates: { canonical: url, languages: { "th-TH": href(path), en: url, "x-default": href(path) } },
    robots: largeImages,
    openGraph: { title, description, type: "website", siteName: brand, locale: "en_US", alternateLocale: "th_TH", url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export { enOccasions, enTools };
export type { Occasion, Tool };
