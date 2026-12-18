import { livePaymentConfig } from "@/lib/payments";
import type { Metadata } from "next";
import AskBuilder from "@/components/ask/AskBuilder";

export const metadata: Metadata = {
  title: "บอกรัก — หนังสือป๊อปอัพ 3D — presentmellow",
  description: "เล่าเรื่องของเราเป็นหนังสือป๊อปอัพ 3D ทีละหน้า แล้วถามคำถามสำคัญ ปุ่ม \"ไม่\" กดยังไงก็ไม่โดน",
};

export default async function AskPage({ searchParams }: PageProps<"/ask">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return <AskBuilder paymentsEnabled={!!(await livePaymentConfig())} key={edit ?? "new"} editId={edit} />;
}
