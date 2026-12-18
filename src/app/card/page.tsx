import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import CardBuilder from "@/components/card/CardBuilder";
export const metadata = metadataFor("/card");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="card">
      <CardBuilder key={id ?? "new"} editId={id} />
    </ToolPage>
  );
}
