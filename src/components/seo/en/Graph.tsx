import { alternateBrandNames, brand, catalog, contact, type Path } from "@/lib/seo/catalog";
import { enModified, enPage, enTitle, enUrl } from "@/lib/seo/en";
import { href } from "@/lib/seo/site";
import type { Pairs } from "./Parts";

/** Structured data for the English pages. The brand and the website are the same entities as on the Thai pages. */
export default function Graph({ path, faq, steps, list }: { path: Path; faq: Pairs; steps?: readonly string[]; list?: readonly Path[] }) {
  const page = enPage(path);
  const url = enUrl(path);
  const org = { "@id": href("/#organization") };
  const website = { "@id": href("/#website") };
  const trail: Path[] = path === "/" ? [] : path.startsWith("/gifts/") ? ["/", "/gifts", path] : ["/", path];
  const image = href(catalog[path].image);
  const graph = [
    {
      ...org, "@type": "Organization", name: brand, alternateName: [...alternateBrandNames], url: href("/"),
      logo: { "@type": "ImageObject", url: href("/logo.png"), width: 720, height: 595 },
      sameAs: contact.profiles,
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: contact.email, availableLanguage: ["th", "en"], areaServed: "TH" },
    },
    { ...website, "@type": "WebSite", name: brand, url: href("/"), publisher: org, inLanguage: ["th-TH", "en"] },
    {
      "@type": "FAQPage", "@id": url + "#page", url, name: enTitle(path), description: page.description, inLanguage: "en",
      isPartOf: website, publisher: org, dateModified: enModified,
      author: {
        "@type": "Organization", "@id": href("/about#team"), name: "presentmellow team", url: href("/en/about"), parentOrganization: org,
        description: "The team that builds and maintains the 11 gift tools on presentmellow",
        knowsAbout: ["interactive 3D gifts", "online greeting cards", "sending gifts on LINE"],
      },
      primaryImageOfPage: { "@type": "ImageObject", url: image, width: 1000, height: 650 },
      breadcrumb: trail.length ? { "@id": url + "#breadcrumb" } : undefined,
      mainEntity: faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
    },
    ...(trail.length ? [{
      "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
      itemListElement: trail.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: enPage(p).name, item: enUrl(p) })),
    }] : []),
    ...(steps ? [{
      "@type": "HowTo", "@id": url + "#howto", name: page.heading, description: page.description, image, inLanguage: "en",
      step: steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, name: `Step ${i + 1}`, text })),
    }] : []),
    ...(list ? [{
      "@type": "ItemList", "@id": url + "#list", name: page.name, numberOfItems: list.length,
      itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: enPage(p).name, url: enUrl(p) })),
    }] : []),
  ];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}
