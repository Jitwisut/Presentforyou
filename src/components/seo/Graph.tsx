import { connection } from "next/server";
import { freeModeOn } from "@/lib/payments";
import { alternateBrandNames, brand, catalog, contact, developer, plansFor, type Path, type Tool } from "@/lib/seo/catalog";
import { href } from "@/lib/seo/site";
import { PACKAGES } from "@/lib/packages";

export type Questions = readonly (readonly [string, string])[];

export function crumbs(path: Path): Path[] {
  if (path === "/") return ["/"];
  if (path.startsWith("/gifts/")) return ["/", "/gifts", path];
  if (path.startsWith("/wishes/")) return ["/", "/wishes", path];
  if (path === "/cake/showcase") return ["/", "/cake", path];
  return ["/", path];
}

// Metadata can lag the promotion briefly. Checkout always checks the database directly.
let promotion: { expires: number; value: Promise<boolean | null> } | undefined;
export async function currentPromotion() {
  if (!promotion || promotion.expires <= Date.now()) {
    promotion = { expires: Date.now() + 30000, value: freeModeOn() };
  }
  return promotion.value;
}

export async function Graph({
  path,
  faq,
  tool,
  steps,
  stepsName,
  featureList,
  list,
  listName,
}: {
  path: Path;
  faq?: Questions;
  tool?: Tool;
  steps?: readonly string[];
  stepsName?: string;
  featureList?: readonly string[];
  list?: readonly Path[];
  listName?: string;
}) {
  if (tool) await connection();
  const free = tool ? await currentPromotion() : null;
  const page = catalog[path];
  const url = href(path);
  const org = { "@id": href("/#organization") };
  const author = {
    "@type": "Organization",
    "@id": href("/about#team"),
    name: "ทีมงาน presentmellow",
    alternateName: developer,
    url: href("/about"),
    description: "ทีมผู้พัฒนาและดูแลเครื่องมือทำของขวัญ 3D ทั้ง 11 แบบบน presentmellow",
    parentOrganization: org,
    knowsAbout: ["ของขวัญดิจิทัล 3D", "การ์ดอวยพรออนไลน์", "การส่งของขวัญผ่าน LINE"],
  };
  const website = { "@id": href("/#website") };
  const id = url + "#page";
  const software = url + "#editor";
  const trail = crumbs(path);
  const pageImage = { "@type": "ImageObject", url: href(page.image), width: 1000, height: 650 };

  const graph = [
    {
      ...org,
      "@type": "Organization",
      name: brand,
      alternateName: [...alternateBrandNames],
      url: href("/"),
      description: catalog["/"].description,
      logo: { "@type": "ImageObject", url: href("/logo.png"), width: 720, height: 595 },
      sameAs: contact.profiles.length ? contact.profiles : undefined,
      contactPoint: contact.email
        ? {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: contact.email,
            availableLanguage: ["th", "en"],
            areaServed: "TH",
          }
        : undefined,
    },
    {
      ...website,
      "@type": "WebSite",
      name: brand,
      alternateName: [...alternateBrandNames],
      url: href("/"),
      description: catalog["/"].description,
      publisher: org,
      inLanguage: "th-TH",
    },
    {
      "@type": faq?.length ? "FAQPage" : "WebPage",
      "@id": id,
      url,
      name: page.title,
      description: page.description,
      inLanguage: "th-TH",
      isPartOf: website,
      publisher: org,
      author,
      dateModified: page.modified,
      primaryImageOfPage: pageImage,
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "[data-speakable]"] },
      breadcrumb: trail.length > 1 ? { "@id": url + "#breadcrumb" } : undefined,
      about: tool ? { "@id": software } : org,
      mainEntity: faq?.map(([name, text]) => ({
        "@type": "Question",
        name,
        acceptedAnswer: { "@type": "Answer", text },
      })),
    },
    ...(trail.length > 1
      ? [{
          "@type": "BreadcrumbList",
          "@id": url + "#breadcrumb",
          itemListElement: trail.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: catalog[p].name,
            item: href(p),
          })),
        }]
      : []),
    ...(tool
      ? [{
          "@type": "WebApplication",
          "@id": software,
          name: page.name,
          url,
          description: page.description,
          screenshot: href(page.image),
          applicationCategory: "DesignApplication",
          operatingSystem: "Web",
          browserRequirements: "เบราว์เซอร์สมัยใหม่บนมือถือและคอมพิวเตอร์ เปิดผ่าน LINE ได้โดยไม่ต้องโหลดแอป",
          inLanguage: "th-TH",
          isAccessibleForFree: plansFor(tool).includes("starter") || free === true,
          featureList: featureList ? [...featureList] : undefined,
          provider: org,
          offers: plansFor(tool)
            .filter(key => key === "starter" || free !== null)
            .map(key => ({
              "@type": "Offer",
              priceCurrency: "THB",
              price: free ? 0 : PACKAGES[key].price,
              availability: "https://schema.org/InStock",
              url,
              name: PACKAGES[key].name,
              description: "ลิงก์เปิดได้ " + PACKAGES[key].duration,
            })),
        }]
      : []),
    ...(steps?.length
      ? [{
          "@type": "HowTo",
          "@id": url + "#howto",
          name: stepsName ?? `วิธีทำ${page.name}`,
          description: page.description,
          image: href(page.image),
          inLanguage: "th-TH",
          totalTime: "PT3M",
          step: steps.map((text, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: `ขั้นที่ ${i + 1}`,
            text,
          })),
        }]
      : []),
    ...(list?.length
      ? [{
          "@type": "ItemList",
          "@id": url + "#list",
          name: listName ?? page.name,
          numberOfItems: list.length,
          itemListElement: list.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: catalog[p].name,
            url: href(p),
          })),
        }]
      : []),
  ];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}
