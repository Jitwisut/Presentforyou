import { currentPromotion } from "@/components/seo/Graph";
import { PACKAGES } from "@/lib/packages";
import { alternateBrandNames, brand, catalog, contact, developer, plansFor, tools, type Path } from "@/lib/seo/catalog";
import { enModified, enPage, enTitle, enTools, enUrl } from "@/lib/seo/en";
import { href } from "@/lib/seo/site";
import { DURATION, type Pairs } from "./Parts";

/** Structured data for the English pages. The brand and the website are the same entities as on the Thai pages. */
export default async function Graph({ path, faq, steps, list }: { path: Path; faq: Pairs; steps?: readonly string[]; list?: readonly Path[] }) {
  const page = enPage(path);
  const url = enUrl(path);
  const org = { "@id": href("/#organization") };
  const website = { "@id": href("/#website") };
  const trail: Path[] = path === "/" ? [] : path.startsWith("/gifts/") ? ["/", "/gifts", path] : ["/", path];
  const image = href(catalog[path].image);
  const tool = tools.find(id => path === `/${id}`);
  const free = tool ? await currentPromotion() : null;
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
        "@type": "Organization", "@id": href("/about#team"), name: "presentmellow team", alternateName: developer, url: href("/en/about"), parentOrganization: org,
        description: "The team that builds and maintains the 11 gift tools on presentmellow",
        knowsAbout: ["interactive 3D gifts", "online greeting cards", "sending gifts on LINE"],
      },
      primaryImageOfPage: { "@type": "ImageObject", url: image, width: 1000, height: 650 },
      about: tool ? { "@id": url + "#editor" } : org,
      breadcrumb: trail.length ? { "@id": url + "#breadcrumb" } : undefined,
      mainEntity: faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
    },
    ...(trail.length ? [{
      "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
      itemListElement: trail.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: enPage(p).name, item: enUrl(p) })),
    }] : []),
    ...(tool ? [{
      "@type": "WebApplication", "@id": url + "#editor", name: page.name, url: href(path), description: page.description,
      screenshot: image, applicationCategory: "DesignApplication", operatingSystem: "Web",
      browserRequirements: "A current browser on a phone or a computer. It also opens inside LINE without an app.",
      inLanguage: "th-TH", // the editor itself is in Thai
      isAccessibleForFree: plansFor(tool).includes("starter") || free === true,
      featureList: [...enTools[tool].takeaways, "Sent as a link or a QR code"],
      provider: org,
      offers: plansFor(tool).filter(id => id === "starter" || free !== null).map(id => ({
        "@type": "Offer", name: PACKAGES[id].name, price: free ? 0 : PACKAGES[id].price, priceCurrency: "THB",
        availability: "https://schema.org/InStock", url, description: `The link stays open for ${DURATION[id]}`,
      })),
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
