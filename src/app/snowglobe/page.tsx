import { livePaymentConfig } from "@/lib/payments";
import Builder from "@/components/globe/Builder";
export const metadata = { title: "ลูกแก้วหิมะ 3D — presentmellow" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return <Builder key={id ?? "new"} editId={id} enabled={!!(await livePaymentConfig())} />;
}
