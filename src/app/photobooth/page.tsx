import type { Metadata } from "next";
import Photobooth from "@/components/booth/Photobooth";

export const metadata: Metadata = {
  title: "โฟโต้บูธ — presentforyou",
  description: "เข้าตู้ ถ่ายรูป แต่งแถบรูปด้วยฟิล์ม สติกเกอร์ ตรายาง แล้วส่งให้คนที่คุณรัก",
};

export default async function PhotoboothPage({ searchParams }: PageProps<"/photobooth">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return <Photobooth key={edit ?? "new"} editId={edit} />;
}
