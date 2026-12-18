import type { MetadataRoute } from "next";
import { site } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: ["*", "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "ClaudeBot", "Applebot"],
      allow: "/",
      disallow: ["/admin", "/api/", "/dashboard", "/search", "/*?*q=", "/*?*search="],
    },
    sitemap: site ? site + "/sitemap.xml" : undefined,
  };
}
