import type { MetadataRoute } from "next";
import { catalog, paths } from "@/lib/seo/catalog";
import { enModified, enPages, enUrl } from "@/lib/seo/en";
import { href } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...paths.map(path => ({ url: href(path), lastModified: catalog[path].modified })),
    ...enPages.map(({ path }) => ({ url: enUrl(path), lastModified: enModified })),
  ];
}
