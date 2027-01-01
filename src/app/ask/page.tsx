import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import { readStart } from "@/lib/start";
import AskBuilder from "@/components/ask/AskBuilder";

export const metadata = metadataFor("/ask");

export default async function AskPage({ searchParams }: PageProps<"/ask">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return (
    <ToolPage tool="ask">
      <AskBuilder key={edit ?? "new"} editId={edit} start={readStart(sp.start)} />
    </ToolPage>
  );
}
