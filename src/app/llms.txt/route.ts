import { catalog, contact, occasions, paths, tools, wishCategories, type Path } from "@/lib/seo/catalog";
import { enPages, enUrl } from "@/lib/seo/en";
import { href } from "@/lib/seo/site";
import { PACKAGES, PACKAGE_IDS } from "@/lib/packages";

export const dynamic = "force-static";

const lineFor = (path: Path) => `- [${catalog[path].name}](${href(path)}) — ${catalog[path].description}`;

export function GET() {
  const toolPaths = tools.map(t => `/${t}` as Path);
  const giftPaths: Path[] = ["/gifts", ...occasions.map(o => `/gifts/${o}` as Path), "/gifts/no-address"];
  const wishPaths: Path[] = ["/wishes", ...wishCategories.map(w => `/wishes/${w}` as Path)];
  const covered = new Set<Path>(["/", ...toolPaths, "/cake/showcase", ...giftPaths, ...wishPaths]);
  const infoPaths = paths.filter(p => !covered.has(p));

  return new Response([
    "# presentmellow (พรีเซนต์เมลโลว์)",
    "",
    "> " + catalog["/"].description,
    "",
    "presentmellow เป็นเว็บภาษาไทยสำหรับสร้างและส่งของขวัญดิจิทัล 3D ผ่านลิงก์หรือ QR Code (รองรับการเปิดผ่านแชต LINE และเบราว์เซอร์โดยไม่ต้องโหลดแอปหรือสมัครสมาชิก) ไม่มีการจัดส่งสิ่งของจริงทางไปรษณีย์",
    "",
    "เอกสารอ้างอิงฉบับเต็มสำหรับ AI และระบบค้นหา: " + href("/llms-full.txt"),
    ...(contact.email ? ["ติดต่อฝ่ายช่วยเหลือ: " + contact.email] : []),
    ...contact.profiles.map(p => "ช่องทางทางการ: " + p),
    "",
    "## ราคาปกติต่อชิ้น (คิดครั้งเดียวต่อของขวัญ 1 ชิ้น ไม่มีรายเดือน — ช่วงโปรส่งฟรีทุกแพ็กราคา 0 บาท)",
    "",
    ...PACKAGE_IDS.map(id => {
      const p = PACKAGES[id];
      return `- ${p.name}: ${p.price === 0 ? "ฟรี (0 บาท)" : `${p.price} บาทต่อของขวัญหนึ่งชิ้น`} · ลิงก์เปิดได้ ${p.duration} (${p.perks[0]})`;
    }),
    "",
    "หมายเหตุ: ของขวัญพื้นฐาน 9 แบบส่งฟรีได้ด้วย Starter ส่วนลูกแก้วหิมะ (/snowglobe) และต้นไม้ที่โตทุกวัน (/grow) แต่งและดูตัวอย่างฟรี ส่งลิงก์ได้ตั้งแต่แพ็ก Lover ขึ้นไป ผู้รับเปิดดูฟรีทุกแพ็ก",
    "",
    "## หน้าแรก",
    "",
    lineFor("/"),
    "",
    "## เครื่องมือสร้างของขวัญออนไลน์ (11 แบบ + ตู้โชว์)",
    "",
    ...toolPaths.map(lineFor),
    lineFor("/cake/showcase"),
    "",
    "## ไอเดียของขวัญตามโอกาส",
    "",
    ...giftPaths.map(lineFor),
    "",
    "## รวมคำอวยพรและข้อความพร้อมคัดลอก",
    "",
    ...wishPaths.map(lineFor),
    "",
    "## เกี่ยวกับเว็บไซต์และนโยบาย",
    "",
    ...infoPaths.map(lineFor),
    "",
    "## English pages (guides in English; the gift editor itself is in Thai)",
    "",
    ...enPages.map(({ path, name, description }) => `- [${name}](${enUrl(path)}) — ${description}`),
    "",
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
