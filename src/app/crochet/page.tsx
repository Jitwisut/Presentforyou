import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import DollBuilder from "@/components/doll/DollBuilder";

export const metadata = metadataFor("/crochet");

export default async function CrochetPage({ searchParams }: PageProps<"/crochet">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return (
    <ToolPage tool="crochet">
      <DollBuilder key={edit ?? "new"} editId={edit} />
    </ToolPage>
  );
}
