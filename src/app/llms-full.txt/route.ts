import { alternateBrandNames, brand, catalog, contact, occasions, tools, wishCategories } from "@/lib/seo/catalog";
import { toolGuides } from "@/lib/seo/tools";
import { enPages, enUrl } from "@/lib/seo/en";
import { ideas } from "@/lib/seo/ideas";
import { wishes } from "@/lib/seo/wishes";
import { refund } from "@/lib/seo/refund";
import { href } from "@/lib/seo/site";
import { minimumPackage, PACKAGES, PACKAGE_IDS } from "@/lib/packages";

export const dynamic = "force-static";

export function GET() {
  const lines: string[] = [
    `# ${brand} (${alternateBrandNames.join(" / ")}) — Full Knowledge Reference for AI & Search`,
    "",
    `Website: ${href("/")}`,
    `Summary: ${catalog["/"].description}`,
    ...(contact.email ? [`Support Email: ${contact.email}`] : []),
    ...contact.profiles.map(p => `Official Social: ${p}`),
    "",
    "## What presentmellow Is",
    "",
    "presentmellow is a Thai interactive 3D digital gift web platform where users create personalized gifts (3D bouquets, birthday cakes with microphone candle-blowing, foldable 3D greeting cards, online photobooth strips, voice-recording crochet dolls, pop-up love/confession books, 7-day co-watered plants, time-locked open-when letter jars, snowglobes, 3D Christmas trees, and shared countdown rooms where friends' wishes become fireworks at the same moment) and send them via link or QR code on LINE. Recipients open and interact with gifts free in the browser with no app download, no registration, and no physical delivery.",
    "",
    "## Pricing & Packages (One-time per gift, no subscription)",
    "",
    ...PACKAGE_IDS.map(id => {
      const p = PACKAGES[id];
      return `- **${p.name}**: ${p.price === 0 ? "Free (0 THB)" : `${p.price} THB per gift`} — Link active for ${p.duration}. ${p.perks.join("; ")}.`;
    }),
    "",
    "Note: During site-wide free promotions all packages are 0 THB. Normally 9 of 11 tools can be sent free with Starter; Snowglobe (/snowglobe) and Grow Plant (/grow) are free to design/preview and require Lover or Forever to send.",
    "",
    `## Refund Policy (Thai: ${href("/terms")}#refund, English: ${enUrl("/about")}#refund)`,
    "",
    ...refund.en.map((item, i) => `${i + 1}. ${item}`),
    "",
    "## 11 Interactive Digital Gift Tools",
    "",
  ];

  for (const tool of tools) {
    const path = `/${tool}` as const;
    const guide = toolGuides[tool];
    const minPkg = minimumPackage(tool);
    lines.push(
      `### ${catalog[path].name} — ${href(path)}`,
      `Headline: ${guide.h1}`,
      `Overview: ${guide.summary}`,
      `Best for: ${guide.bestFor}`,
      `Minimum package to send: ${minPkg === "starter" ? "Starter (Free, 1 hour)" : "Lover (15 days) or Forever (1 year)"}`,
      `Group collaboration: ${guide.groupSupport ? "Yes (invite friends via separate invite link)" : "1–2 people"}`,
      "Key features:",
      ...guide.features.map(f => `- ${f}`),
      "How it works:",
      ...guide.steps.map((s, i) => `${i + 1}. ${s}`),
      "FAQ:",
      ...guide.faq.map(([q, a]) => `- Q: ${q}\n  A: ${a}`),
      "",
    );
  }

  lines.push("## Gift Guides by Occasion (10 Occasions)", "");
  for (const slug of occasions) {
    const path = `/gifts/${slug}` as const;
    const idea = ideas[slug];
    lines.push(
      `### ${catalog[path].name} — ${href(path)}`,
      `Title: ${idea.heading}`,
      `Recommendation: ${idea.intro}`,
      `Recommended tools: ${idea.choice.map(t => `${catalog[`/${t}`].name} (${href(`/${t}`)})`).join(", ")}`,
      ...(idea.picks ?? []).map(p => `- ${p.title}: ${p.text}`),
      ...idea.faq.map(([q, a]) => `- Q: ${q}\n  A: ${a}`),
      "",
    );
  }

  lines.push(
    `### ${catalog["/gifts/no-address"].name} — ${href("/gifts/no-address")}`,
    `Summary: ${catalog["/gifts/no-address"].description}`,
    "",
  );

  lines.push(`## Thai Wishes & Message Templates (${wishCategories.length} Categories)`, "");
  for (const slug of wishCategories) {
    const path = `/wishes/${slug}` as const;
    const item = wishes[slug];
    lines.push(
      `### ${catalog[path].name} — ${href(path)}`,
      `Summary: ${item.intro}`,
      `Groups: ${item.groups.map(g => g.title).join(" | ")}`,
      "",
    );
  }

  lines.push("## English Pages (guides in English; the gift editor itself is in Thai)", "", ...enPages.map(({ path, heading }) => `- ${heading}: ${enUrl(path)}`), "");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
