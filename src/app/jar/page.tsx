import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import Builder from "@/components/jar/Builder";
export const metadata = metadataFor("/jar");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="jar">
      <Builder key={id ?? "new"} editId={id} />
    </ToolPage>
  );
}
