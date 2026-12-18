import "server-only";
import type { Metadata } from "next";
import { brand, catalog, type Path } from "./catalog";

// TODO_SEO_DATA Set SITE_URL to the verified public HTTPS origin before building.
// Never derive canonical URLs from the request Host or a preview deployment.
function origin(value?: string) {
  if (!value) return;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.href !== url.origin + "/") {
    throw new Error("SITE_URL must be a public HTTPS origin without a path, credentials or query");
  }
  return url.origin;
}
export const site = origin(process.env.SITE_URL);
export const href = (path: string) => site ? site + path : path;
export const privatePage = { index: false, follow: false } as const;
export function metadataFor(path: Path): Metadata {
  const { title, description } = catalog[path];
  const url = site ? href(path) : undefined;
  const images = site ? [{ url: href("/logo.png"), alt: brand }] : undefined;
  return {
    title, description,
    alternates: url ? { canonical: url, languages: { "th-TH": url } } : undefined,
    openGraph: { title, description, type: "website", siteName: brand, locale: "th_TH", url, images },
    twitter: { card: "summary", title, description, images },
  };
}
