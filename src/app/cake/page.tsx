import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import CakeBuilder from "@/components/cake/CakeBuilder";

export const metadata = metadataFor("/cake");

export default async function CakePage({ searchParams }: PageProps<"/cake">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return (
    <ToolPage tool="cake">
      <CakeBuilder key={edit ?? "new"} editId={edit} />
    </ToolPage>
  );
}
