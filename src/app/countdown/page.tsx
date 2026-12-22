import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import Builder from "@/components/countdown/Builder";
export const metadata = metadataFor("/countdown");
export default async function Page({ searchParams }: PageProps<"/countdown">) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="countdown">
      <Builder key={id ?? "new"} editId={id} />
    </ToolPage>
  );
}
