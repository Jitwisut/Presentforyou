import type { MetadataRoute } from "next";
import { catalog, paths } from "@/lib/seo/catalog";
import { href, site } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!site) return [];
  return paths.map(path => ({ url: href(path), lastModified: catalog[path].modified }));
}
