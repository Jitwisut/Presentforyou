import "server-only";
import type { Metadata } from "next";
import { brand, catalog, type Path } from "./catalog";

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
export function metadataFor(path: Path): Metadata {
  const { title, description } = catalog[path];
  const url = href(path);
  const images = [{ url: href("/logo.png"), width: 720, height: 595, alt: brand }];
  return {
    title, description,
    alternates: { canonical: url, languages: { "th-TH": url } },
    openGraph: { title, description, type: "website", siteName: brand, locale: "th_TH", url, images },
    twitter: { card: "summary", title, description, images },
  };
}
