import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import Builder from "@/components/grow/Builder";
export const metadata = metadataFor("/grow");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="grow">
      <Builder key={id ?? "new"} editId={id} />
    </ToolPage>
  );
}
