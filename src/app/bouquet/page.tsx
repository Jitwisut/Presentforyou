import type { Metadata } from "next";
import { Suspense } from "react";
import Builder from "@/components/bouquet/Builder";

export const metadata: Metadata = {
  title: "จัดช่อดอกไม้ 3D — presentforyou",
  description: "จัดช่อดอกไม้ 3D ด้วยตัวเอง ใส่การ์ด รูป และเสียง แล้วส่งเป็นลิงก์",
};

export default function BouquetPage() {
  return (
    <Suspense>
      <Builder />
    </Suspense>
  );
}
