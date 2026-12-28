import { notFound } from "next/navigation";
import Guide from "@/components/seo/en/Guide";
import { occasions } from "@/lib/seo/catalog";
import { enMetadata, enOccasions } from "@/lib/seo/en";
import { ideas } from "@/lib/seo/ideas";

export const dynamicParams = false;
export const generateStaticParams = () => occasions.map(slug => ({ slug }));

async function find(params: PageProps<"/en/gifts/[slug]">["params"]) {
  const { slug } = await params;
  return occasions.find(id => id === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/en/gifts/[slug]">) {
  return enMetadata(`/gifts/${await find(params)}`);
}

export default async function EnglishOccasion({ params }: PageProps<"/en/gifts/[slug]">) {
  const slug = await find(params);
  const { choice, color, relatedOccasions } = ideas[slug];
  return (
    <Guide path={`/gifts/${slug}`} guide={enOccasions[slug]} start={choice} color={color}
      related={[...choice.map(t => `/${t}` as const), ...relatedOccasions.map(o => `/gifts/${o}` as const)]} />
  );
}
