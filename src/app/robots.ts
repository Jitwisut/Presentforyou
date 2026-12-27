import type { MetadataRoute } from "next";
import { site } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: ["*", "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "ClaudeBot", "Applebot"],
      // the public price switch: without it Google renders our pages with the promotion unknown
      allow: ["/", "/api/site"],
      disallow: ["/admin", "/api/", "/dashboard", "/search", "/*?*q=", "/*?*search="],
    },
    sitemap: site + "/sitemap.xml",
  };
}
