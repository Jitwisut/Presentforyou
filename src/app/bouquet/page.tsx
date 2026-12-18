import ToolPage from "@/components/seo/ToolPage";
import { metadataFor } from "@/lib/seo/site";
import { Suspense } from "react";
import Builder from "@/components/bouquet/Builder";

export const metadata = metadataFor("/bouquet");

export default function BouquetPage() {
  return (
    <ToolPage tool="bouquet">
      <Suspense fallback={<div className="min-h-dvh p-6 text-center" role="status">กำลังเตรียมช่อดอกไม้…</div>}>
        <Builder />
      </Suspense>
    </ToolPage>
  );
}
