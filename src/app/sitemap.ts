import type { MetadataRoute } from "next";
import { catalog, paths } from "@/lib/seo/catalog";
import { enModified, enPages, enUrl } from "@/lib/seo/en";
import { publicReviews } from "@/lib/reviews";
import { href } from "@/lib/seo/site";

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const newest = (await publicReviews())?.items[0];
  return [
    ...paths.map(path => ({ url: href(path), lastModified: catalog[path].modified })),
    ...enPages.map(({ path }) => ({ url: enUrl(path), lastModified: enModified })),
    ...(newest ? [{ url: href("/reviews"), lastModified: newest.date.slice(0, 10) }] : []),
  ];
}
