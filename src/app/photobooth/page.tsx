import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import Photobooth from "@/components/booth/Photobooth";

export const metadata = metadataFor("/photobooth");

export default async function PhotoboothPage({ searchParams }: PageProps<"/photobooth">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return (
    <ToolPage tool="photobooth">
      <Photobooth key={edit ?? "new"} editId={edit} />
    </ToolPage>
  );
}
