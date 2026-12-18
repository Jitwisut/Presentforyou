import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import Builder from "@/components/globe/Builder";
export const metadata = metadataFor("/snowglobe");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="snowglobe">
      <Builder key={id ?? "new"} editId={id} />
    </ToolPage>
  );
}
