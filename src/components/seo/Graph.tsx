import { connection } from "next/server";
import { freeModeOn } from "@/lib/payments";
import { brand, catalog, contact, plansFor, type Path, type Tool } from "@/lib/seo/catalog";
import { href } from "@/lib/seo/site";
import { PACKAGES } from "@/lib/packages";

export type Questions = readonly (readonly [string, string])[];

export function crumbs(path: Path): Path[] {
  if (path === "/") return ["/"];
  if (path.startsWith("/gifts/")) return ["/", "/gifts", path];
  if (path === "/cake/showcase") return ["/", "/cake", path];
  return ["/", path];
}

// Metadata can lag the promotion briefly. Checkout always checks the database directly.
let promotion: { expires: number; value: Promise<boolean | null> } | undefined;
async function promotionForOffers() {
  await connection();
  if (!promotion || promotion.expires <= Date.now()) {
    promotion = { expires: Date.now() + 30000, value: freeModeOn() };
  }
  return promotion.value;
}

export async function Graph({ path, faq, tool }: { path: Path; faq?: Questions; tool?: Tool }) {
  const free = tool ? await promotionForOffers() : null;
  const page = catalog[path];
  const url = href(path);
  const org = { "@id": href("/#organization") };
  const website = { "@id": href("/#website") };
  const id = url + "#page";
  const software = url + "#editor";
  const trail = crumbs(path);
  const graph = [
    {
      ...org, "@type": "Organization", name: brand, url: href("/"), logo: href("/logo.png"),
      sameAs: contact.profiles.length ? contact.profiles : undefined,
      contactPoint: contact.email ? { "@type": "ContactPoint", contactType: "customer support", email: contact.email } : undefined,
    },
    { ...website, "@type": "WebSite", name: brand, url: href("/"), publisher: org, inLanguage: "th-TH" },
    {
      "@type": faq?.length ? "FAQPage" : "WebPage", "@id": id, url, name: page.title,
      description: page.description, inLanguage: "th-TH", isPartOf: website, publisher: org,
      dateModified: page.modified,
      breadcrumb: trail.length > 1 ? { "@id": url + "#breadcrumb" } : undefined,
      about: tool ? { "@id": software } : org,
      mainEntity: faq?.map(([name, text]) => ({
        "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
      })),
    },
    ...(trail.length > 1 ? [{
      "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
      itemListElement: trail.map((p, i) => ({
        "@type": "ListItem", position: i + 1, name: catalog[p].name, item: href(p),
      })),
    }] : []),
    ...(tool ? [{
      "@type": "WebApplication", "@id": software, name: page.name, url,
      description: page.description, applicationCategory: "DesignApplication",
      operatingSystem: "Web", inLanguage: "th-TH", provider: org,
      offers: plansFor(tool).filter(key => key === "starter" || free !== null).map(key => ({
        "@type": "Offer", priceCurrency: "THB", price: free ? 0 : PACKAGES[key].price,
        name: PACKAGES[key].name, description: "ลิงก์เปิดได้ " + PACKAGES[key].duration,
      })),
    }] : []),
  ];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}
