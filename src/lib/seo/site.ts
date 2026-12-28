import "server-only";
import type { Metadata } from "next";
import { brand, catalog, type Path } from "./catalog";
import { enPath } from "../lang";

// The apex redirects permanently to www. Use the final origin even without deployment settings.
const production = "https://www.presentmellow.com";

// Never derive canonical URLs from the request Host or a preview deployment.
function origin(value?: string) {
  if (!value) return production;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.href !== url.origin + "/") {
    throw new Error("SITE_URL must be a public HTTPS origin without a path, credentials or query");
  }
  return url.origin === "https://presentmellow.com" ? production : url.origin;
}

export const site = origin(process.env.SITE_URL?.trim());
export const href = (path: string) => site + path;
export const privatePage = { index: false, follow: false } as const;

/** Lets Google show the full share image in Discover and search. */
export const largeImages = { index: true, follow: true, "max-image-preview": "large" } as const;

export function metadataFor(path: Path): Metadata {
  const { name, title, description, image } = catalog[path];
  const url = href(path);
  const en = enPath(path);
  const alt = path === "/" ? `${brand} — ของขวัญออนไลน์ 3D ส่งลิงก์ผ่าน LINE` : `${name} — ${brand}`;
  const images = [{ url: href(image), width: 1000, height: 650, alt }];
  return {
    title,
    description,
    alternates: { canonical: url, languages: { "th-TH": url, ...(en && { en: href(en) }), "x-default": url } },
    robots: largeImages,
    openGraph: { title, description, type: "website", siteName: brand, locale: "th_TH", url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
