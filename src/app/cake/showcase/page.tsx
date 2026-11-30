import type { Metadata } from "next";
import Showcase from "@/components/cake/Showcase";

export const metadata: Metadata = {
  title: "ตู้โชว์เค้ก — presentforyou",
  description: "เค้กที่ทุกคนแต่งเอง แตะดูใกล้ ๆ แล้วกดหัวใจให้ก้อนที่ชอบ",
};

export default function ShowcasePage() {
  return <Showcase />;
}
