import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import { readStart } from "@/lib/start";
import { openerOf } from "@/lib/card";
import { cardOccasion } from "@/lib/season";
import CardBuilder from "@/components/card/CardBuilder";
export const metadata = metadataFor("/card");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[]; start?: string | string[] }>;
}) {
  const { edit, start } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="card">
      <CardBuilder key={id ?? "new"} editId={id} start={readStart(start)} first={openerOf(cardOccasion(new Date()))} />
    </ToolPage>
  );
}
