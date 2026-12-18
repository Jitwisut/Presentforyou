# presentmellow · รายงาน SEO, AEO และ GEO ภาษาไทย

ตรวจจากโค้ดสาขา `feat/greeting-card` และ production build ในเครื่อง 18 ธันวาคม 2026 (UTC) ขอบเขตคือหน้าเว็บภาษาไทยสำหรับทุกกลุ่มผู้รับ ขณะตรวจยังไม่มีโดเมนหลักที่ยืนยัน จึงไม่ได้ทดสอบสถานะการจัดทำดัชนี อันดับ หรือยอดคลิกของเว็บจริง

## 1. ไฟล์ที่เกี่ยวข้อง

### สร้างใหม่

- `src/lib/seo/catalog.ts` เก็บชื่อ เส้นทาง คำอธิบาย วันที่ปรับเนื้อหา แพ็กเกจที่ใช้ได้ และช่องทางสาธารณะ
- `src/lib/seo/site.ts` ตรวจ origin และสร้าง metadata
- `src/lib/seo/ideas.ts` เก็บคำแนะนำ ตัวอย่างข้อความ และคำถามสำหรับแต่ละโอกาส
- `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/llms.txt/route.ts` ใช้รายการหน้าสาธารณะร่วมกันสำหรับ sitemap และคู่มือ AI
- `src/app/my/layout.tsx` ป้องกันการจัดทำดัชนีหน้าจัดการของขวัญ
- `src/components/seo/Graph.tsx`, `src/components/seo/Content.tsx`, `src/components/seo/ToolPage.tsx` สร้างข้อมูลเชื่อมโยง เส้นทางนำทาง ตารางราคา คำถาม และคู่มือใต้หน้าเครื่องมือ
- `src/app/gifts/page.tsx`, `src/app/gifts/[slug]/page.tsx` หน้ารวมและหน้าแยกตามโอกาส
- `src/app/about/page.tsx`, `src/app/privacy/page.tsx` แนะนำบริการและวิธีดูแลข้อมูล
- `scripts/seo-check.mjs` ตรวจหน้า HTML จริงโดยไม่ต้องรัน JavaScript ของเว็บ
- `docs/seo-th.md` รายงานนี้

### แก้ไข

- `next.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx` ควบคุม query แก้ไข ภาษา และเนื้อหาหน้าแรก
- `src/app/bouquet/page.tsx`, `src/app/card/page.tsx`, `src/app/cake/page.tsx`, `src/app/cake/showcase/page.tsx`, `src/app/crochet/page.tsx`, `src/app/ask/page.tsx`, `src/app/photobooth/page.tsx`, `src/app/snowglobe/page.tsx`, `src/app/christmas/page.tsx` เพิ่ม metadata และเนื้อหาสาธารณะจากเซิร์ฟเวอร์
- `src/components/booth/Photobooth.tsx`, `src/components/card/CardBuilder.tsx`, `src/components/christmas/ChristmasBuilder.tsx`, `src/components/globe/Builder.tsx` ปรับลำดับหัวข้อและ landmark
- `src/components/Doodles.tsx`, `src/components/Header.tsx` ปรับรูปภาพและเมนู
- `src/components/GiftCheckout.tsx`, `src/lib/packages.ts` แก้ข้อความเงื่อนไขการส่งฟรี โดยไม่เปลี่ยนการชำระเงิน

## 2. ผลการปรับและการตรวจสอบ

| ด้าน | สิ่งที่ทำ | หลักฐานในเครื่อง |
|---|---|---|
| SEO | กำหนด title, description, canonical, th-TH, Open Graph, Twitter Card, robots และ sitemap | ตรวจ 19 หน้า ชื่อและคำอธิบายไม่ซ้ำ ความยาว 50–60 และ 140–155 ตามลำดับ นับด้วย JavaScript string length |
| AEO | เนื้อหาวิธีใช้และราคาใน HTML แรก หัวข้อ คำตอบ ขั้นตอน และตารางจริง | หน้าเครื่องมือทั้ง 8 อ่านวิธีใช้ได้โดยไม่ต้องโหลด 3D หน้าเว็บสาธารณะมี main และ H1 อย่างละ 1 จุดใน HTML เริ่มต้น |
| GEO | เชื่อม Organization, WebSite, WebPage หรือ FAQPage, BreadcrumbList, WebApplication และ Offer ตามบริบท | JSON.parse ผ่าน 19 หน้า คำถามพร้อมคำตอบตรงกันทั้ง 19 ข้อ ราคาและข้อยกเว้นลูกแก้วผ่านการตรวจ |
| การค้นพบ | หน้ารวม /gifts คู่มือ 6 หน้า และ /llms.txt | ทดสอบ 19 URL ใน sitemap เมื่อกำหนด SITE_URL และตรวจ XML แล้ว |
| ข้อมูลส่วนตัว | ไม่นำ /my, /g/*, /join/*, /admin, API หรือ URL ที่มีพารามิเตอร์ลง sitemap | ตรวจ noindex ของ /my, /admin/login และ HTTP header ของ ?edit= ทั้ง 8 หน้า ตรวจ /g และ /join จากโค้ด ไม่เรียกข้อมูลของผู้รับจริง |
| ประสิทธิภาพ | ปรับการโหลดโลโก้ รูปหลัก และรูปใต้จอ คงการโหลดฉาก 3D แบบแยก | Chromium ขนาด 390 × 812 ในเครื่อง 13 หน้าไม่พบภาพเสียหรือหน้าเกินความกว้างจอในช่วงที่ตรวจ ยังไม่ใช่ข้อมูล Core Web Vitals จากผู้ใช้จริง |

ตรวจ `npm run build` ทั้งกรณีมีและไม่มี SITE_URL, `node_modules/.bin/tsc --noEmit --incremental false` และ `git diff --check` ผ่าน ผล `npm run lint` ไม่มี error มี warning เดิมใน `src/lib/cardRender.ts` บรรทัด 74 และ 204 ทดสอบ 308 ของ /bouquet/ และ 404 ของคู่มือที่ไม่มีอยู่แล้ว รายการเค้กจากผู้ใช้ยังโหลดจากไคลเอนต์ ส่วนหัวข้อและคำอธิบายตู้โชว์อ่านได้จาก HTML แรก

### งานวิจัยคีย์เวิร์ดไทย

ตรวจคำที่ปรากฏในผลค้นหาภาษาไทยและหน้าเว็บตัวอย่าง แยกตามสิ่งที่คนค้นหาต้องการทำ ลำดับด้านล่างเป็นข้อเสนอจากความสอดคล้องกับฟีเจอร์ ยังไม่มีข้อมูลปริมาณค้นหาหรือความยากในการแข่งขัน

| คำค้นที่เสนอ | หน้าเป้าหมาย | เหตุผลและตัวอย่างที่ใช้เทียบ |
|---|---|---|
| ของขวัญออนไลน์ ทำของขวัญส่งเป็นลิงก์ ของขวัญออนไลน์ฟรี | / และ /gifts | หน้าแรกตอบวิธีส่งและข้อจำกัดของฟรี หน้ารวมช่วยเลือกตามโอกาส |
| จัดช่อดอกไม้ออนไลน์ฟรี ช่อดอกไม้ดิจิทัล ส่งดอกไม้ผ่าน LINE | /bouquet | แยกเจตนาส่งลิงก์ออกจากการจัดส่งดอกไม้จริงที่ปรากฏใน [posyforyou](https://www.posyforyou.com/bouquet) |
| เค้กวันเกิดออนไลน์ เป่าเทียนผ่านไมค์ แต่งเค้ก 3D | /cake | อธิบายการเป่าเทียนและตัดเค้ก เทียบ [หน้าแต่งเค้ก](https://www.posyforyou.com/cake) |
| ไอเดียแต่งเค้กวันเกิด | /cake/showcase | ให้คนที่ต้องการดูแบบไปยังตู้โชว์ก่อนเริ่มสร้าง |
| เว็บเซอร์ไพรส์วันเกิดแฟน ของขวัญวันเกิดออนไลน์ | /gifts/birthday | เทียบทางเลือกสำหรับคนที่ว่างพร้อมกันและคนที่ร่วมเขียนคนละเวลา ดู [Tigersary](https://www.tigersary.com/) |
| ของขวัญวันครบรอบให้แฟน เว็บบอกรักจากรูปคู่ | /gifts/anniversary และ /ask | แยกคู่มือเล่าเรื่องจากหน้าทำหนังสือ ดู [The Memory](https://memory.korat.tech/) |
| ทำการ์ดอวยพรฟรี การ์ดกลุ่มออนไลน์ การ์ดอำลาเพื่อนร่วมงาน การ์ดขอบคุณครู | /card และ /gifts/group-card | แยกหน้าสร้างออกจากวิธีชวนคนร่วมเซ็น ดู [Greetings Island](https://www.greetingsisland.com/th/group-cards) |
| ของขวัญให้แฟนอยู่ไกล ตุ๊กตาอัดเสียงออนไลน์ | /gifts/long-distance และ /crochet | ตอบเรื่องเวลาเปิดและการฝากเสียง เทียบกลุ่มคำเกี่ยวกับระยะทางจาก [Wrapful](https://wrapful.app/th/khong-khwan-faen-yu-klai) |
| โฟโต้บูธออนไลน์ ถ่ายรูปคู่คนละที่ ถ่ายแถบรูปกับเพื่อน | /photobooth | อธิบายการแยกช่องและชวนเพื่อนถ่าย ดู [LensBooth](https://lensbooth.app/th/) |
| ช่อดอกไม้วาเลนไทน์ออนไลน์ ลิงก์บอกรัก | /gifts/valentine | เสนอการจับคู่สีและคำเขียน สอดคล้องกับคำตามโอกาสที่พบใน [The Memory](https://memory.korat.tech/) |
| ต้นคริสต์มาสออนไลน์ ซ่อนคำอวยพร ลูกแก้วหิมะใส่รูป | /christmas, /snowglobe และ /gifts/christmas | เปรียบเทียบสองเครื่องมือในหน้าคู่มือ ดูบริบทคำอวยพรบนต้นไม้จาก [Deco My Tree](https://www.decomytree.org/th) |

หน้าคู่มือใช้โครงสร้างร่วมกันพร้อมเนื้อหาเฉพาะแต่ละโอกาส หากขยายคลังความรู้ แนะนำหน้าอธิบายคำว่า “เวลาเปิด” “อายุลิงก์” และ “ลิงก์ชวนร่วมทำ” พร้อมตัวอย่างเวลา และหน้าเปรียบเทียบการ์ดกลุ่มกับช่อดอกไม้กลุ่ม ใช้หัวข้อผู้รับ วิธีร่วมทำ เวลาปิดรับ และค่าใช้จ่าย หลีกเลี่ยงการกล่าวอ้างเกี่ยวกับคู่แข่งโดยไม่มีข้อมูลยืนยัน

## 3. TODO_SEO_DATA และขั้นตอนเปิดใช้งาน

1. ตั้ง `SITE_URL` เป็น origin HTTPS ของโดเมนหลักที่ยืนยันแล้ว ไม่มี path หรือ query ทั้งตอน build และตอนรัน แล้ว build ใหม่ ถ้ายังไม่ตั้ง ระบบจะงด canonical, hreflang, URL และภาพแชร์แบบ absolute รวมถึงรายการ sitemap เพื่อไม่ส่งโดเมนผิดออกสู่สาธารณะ
2. เติมชื่อผู้ดำเนินการในหน้าเกี่ยวกับเราและอีเมลสาธารณะกับลิงก์ทางการใน `contact` ของ `src/lib/seo/catalog.ts` เพื่อเปิดส่วนติดต่อและ sameAs ข้อมูลที่ไม่มีจะไม่ถูกเผยแพร่
3. หน้า /privacy เป็นคู่มือการแชร์เท่านั้น ต้องยืนยันผู้ดูแลข้อมูล ระยะเก็บไฟล์ ผู้ประมวลผล ช่องทางขอใช้สิทธิ และนโยบายฉบับเต็มก่อนประกาศ หากเพิ่มบทความภายหลัง ให้ใช้ผู้เขียนและวันเผยแพร่จริง ไม่สร้างรีวิวหรือผู้เชี่ยวชาญสมมติ
4. ทดสอบซ้ำด้วย `npm run build` และ `npm run start` จากนั้นเปิดอีกเทอร์มินัลใน environment เดียวกัน รัน `node scripts/seo-check.mjs http://localhost:3000` ตรวจว่า sitemap มี 19 รายการก่อนส่งไปภายนอก เมื่อเปลี่ยนสาระสำคัญ ให้อัปเดตวันที่เฉพาะหน้าผ่านอาร์กิวเมนต์ที่สี่ของ page ใน catalog
5. หลัง deploy ตรวจ /robots.txt, /sitemap.xml, /llms.txt และรูปแชร์จากโดเมนจริง ยืนยันเว็บไซต์แล้วส่ง sitemap ผ่าน [Google Search Console](https://support.google.com/webmasters/answer/7451001?hl=en) และ [Bing Webmaster Tools](https://www.bing.com/webmasters/about) ใช้ [Schema Markup Validator](https://validator.schema.org/) ตรวจชนิดข้อมูลและเช็ก HTML ผ่าน URL Inspection เพิ่มเติม การตรวจ syntax ในเครื่องไม่รับรอง rich results
6. หากใช้ [IndexNow](https://www.indexnow.org/documentation) ให้สร้างและยืนยันกุญแจบนโฮสต์จริง แล้วแจ้งเฉพาะ URL สาธารณะที่เปลี่ยนแปลง อย่าส่งลิงก์ส่วนตัว เปิดให้บอตเข้าถึงคำสั่ง noindex ของหน้า /my และลิงก์ส่วนตัวตาม [แนวทาง Google](https://developers.google.com/search/docs/crawling-indexing/block-indexing) ตรวจ CDN และ firewall สำหรับ [OAI-SearchBot](https://developers.openai.com/api/docs/bots/) และบอตที่ต้องการรองรับ
7. ใช้โปรไฟล์จริงของแบรนด์และตัวอย่างของขวัญที่ได้รับอนุญาตเพื่อแนะนำเว็บภายนอก วัด impressions, clicks และ CTR แยกหน้าและคำค้นหลังมีข้อมูล ตรวจ Core Web Vitals จากผู้ใช้จริงอีกครั้ง ไม่มีการรับประกันอันดับหรือการถูกอ้างโดย AI
