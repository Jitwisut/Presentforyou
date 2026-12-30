import { notFound } from "next/navigation";
import Guide from "@/components/seo/en/Guide";
import { tools } from "@/lib/seo/catalog";
import { enMetadata, enTools } from "@/lib/seo/en";
import { toolGuides } from "@/lib/seo/tools";

// Prices in the structured data follow the free promotion within a few minutes.
export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => tools.map(tool => ({ tool }));

async function find(params: PageProps<"/en/[tool]">["params"]) {
  const { tool } = await params;
  return tools.find(id => id === tool) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/en/[tool]">) {
  return enMetadata(`/${await find(params)}`);
}

export default async function EnglishTool({ params }: PageProps<"/en/[tool]">) {
  const tool = await find(params);
  const { relatedOccasions, relatedTools } = toolGuides[tool];
  return (
    <Guide path={`/${tool}`} guide={enTools[tool]} start={[tool]} color="bg-pink"
      related={[...relatedOccasions.map(o => `/gifts/${o}` as const), ...relatedTools.map(t => `/${t}` as const)]} />
  );
}
