import { livePaymentConfig } from "@/lib/payments";
import type { Metadata } from "next";
import DollBuilder from "@/components/doll/DollBuilder";

export const metadata: Metadata = {
  title: "ถักตุ๊กตา 3D — presentmellow",
  description: "เลือกตัว สีไหมพรม หน้าตา เสื้อผ้า แล้วส่งให้เขาดูตุ๊กตาถูกถักขึ้นมาทีละแถว บีบแล้วพูดด้วยเสียงคุณ",
};

export default async function CrochetPage({ searchParams }: PageProps<"/crochet">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return <DollBuilder paymentsEnabled={!!(await livePaymentConfig())} key={edit ?? "new"} editId={edit} />;
}
