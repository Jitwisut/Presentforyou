import { catalog, paths } from "@/lib/seo/catalog";
import { href } from "@/lib/seo/site";
import { PACKAGES, PACKAGE_IDS } from "@/lib/packages";

export const dynamic = "force-static";
export function GET() {
  return new Response([
    "# presentmellow", "", "> " + catalog["/"].description, "",
    "ของขวัญเป็นดิจิทัล ผู้รับเปิดผ่านเว็บได้ฟรี ไม่มีการจัดส่งสินค้าทางไปรษณีย์", "",
    "## ราคาปกติต่อชิ้น (ช่วงส่งฟรีทุกแพ็กมีราคา 0 บาท ตรวจสถานะที่หน้าเว็บ)", "",
    ...PACKAGE_IDS.map(id => {
      const p = PACKAGES[id];
      return `- ${p.name} ${p.price} บาท ลิงก์เปิดได้ ${p.duration}`;
    }),
    "", "ลูกแก้วหิมะแต่งฟรี ส่งได้ตั้งแต่ Lover ขึ้นไป เงื่อนไขอาจต่างกันตามของตกแต่งที่เลือก", "",
    "## หน้าสาธารณะ", "",
    ...paths.map(path => `- [${catalog[path].name}](${href(path)}) — ${catalog[path].description}`), "",
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
