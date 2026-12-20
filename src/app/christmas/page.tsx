import { PACKAGES } from "@/lib/packages";
import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import Link from "@/components/FeedbackLink";
import ChristmasBuilder from "@/components/christmas/ChristmasBuilder";

export const metadata = metadataFor("/christmas");

export default async function ChristmasPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return (
    <ToolPage tool="christmas">
      <div className="bg-sky p-2 text-center text-sm">
        <Link href="/snowglobe" className="font-bold underline">
          ลองแต่งลูกแก้วหิมะ 3D · ส่ง {PACKAGES.lover.price} บาท
        </Link>
      </div>
      <ChristmasBuilder key={id ?? "new"} editId={id} />
    </ToolPage>
  );
}
