# ผลการวัด Chromium ราย URL

[กลับรายงาน](README.md) · M = 390×844 · D = 1440×900 · วัดหลัง DOMContentLoaded ประมาณ 900 ms และรอจับภาพ ใช้โปรไฟล์แยก ไม่มี session คอลัมน์ HTTP เป็นผลปลายทางการนำทาง ไม่บอกสิทธิ์ของหน้าเดิม

ค่าเล็ก/ทั้งหมดเป็นจำนวน element ที่กว้างหรือสูงน้อยกว่า 44 CSS px เทียบกับ a, button, input, textarea, select และ summary ที่มี offsetHeight รวมลิงก์ในข้อความและ input ที่ซ่อนด้วย sr-only ไม่รวมพื้นที่ขยายของ label จึงใช้คัดจุดตรวจเท่านั้น ไม่ใช่จำนวนข้อผิด WCAG วัดส่วนล้นจาก scrollWidth ลบ innerWidth ของเอกสาร ผล axe เป็นจำนวนกฎที่แจ้ง violation ตามแท็ก wcag2a, wcag2aa, wcag21aa, wcag22aa ใน snapshot เริ่มต้น

| URL | ปลายทาง M / D | HTTP M / D | เล็ก/ทั้งหมด M | เล็ก/ทั้งหมด D | ล้น px M / D | axe M / D |
|---|---|---|---|---|---|---|
| / | / / / | 200 / 200 | 19/32 | 23/36 | 0 / 0 | 0 / 0 |
| /about | /about / /about | 200 / 200 | 12/13 | 15/17 | 0 / 0 | 0 / 0 |
| /account | /account / /account | 200 / 200 | 3/4 | 3/4 | 0 / 0 | 0 / 0 |
| /admin | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/gifts | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/login | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/orders | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/payments | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/plans | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/reports | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /admin/settings | /admin/login / /admin/login | 200 / 200 | 0/4 | 0/4 | 0 / 0 | 0 / 0 |
| /ask | /ask / /ask | 200 / 200 | 15/36 | 15/36 | 0 / 0 | 0 / 0 |
| /auth/callback | /login / /login | 200 / 200 | 3/9 | 3/9 | 0 / 0 | 0 / 0 |
| /bouquet | /bouquet / /bouquet | 200 / 200 | 33/52 | 35/52 | 0 / 0 | 0 / 0 |
| /cake | /cake / /cake | 200 / 200 | 47/72 | 47/72 | 0 / 0 | 0 / 0 |
| /cake/showcase | /cake/showcase / /cake/showcase | 200 / 200 | 13/14 | 13/14 | 0 / 0 | 0 / 0 |
| /card | /card / /card | 200 / 200 | 9/39 | 10/39 | 0 / 0 | 0 / 0 |
| /christmas | /christmas / /christmas | 200 / 200 | 17/63 | 17/63 | 0 / 0 | 0 / 0 |
| /crochet | /crochet / /crochet | 200 / 200 | 77/97 | 77/97 | 0 / 0 | 0 / 0 |
| /g/audit-missing | /g/audit-missing / /g/audit-missing | 200 / 200 | 1/2 | 1/2 | 0 / 0 | 0 / 0 |
| /gifts | /gifts / /gifts | 200 / 200 | 10/16 | 13/20 | 0 / 0 | 0 / 0 |
| /gifts/anniversary | /gifts/anniversary / /gifts/anniversary | 200 / 200 | 12/14 | 15/18 | 0 / 0 | 0 / 0 |
| /gifts/birthday | /gifts/birthday / /gifts/birthday | 200 / 200 | 11/14 | 15/18 | 0 / 0 | 0 / 0 |
| /gifts/christmas | /gifts/christmas / /gifts/christmas | 200 / 200 | 12/14 | 15/18 | 0 / 0 | 0 / 0 |
| /gifts/group-card | /gifts/group-card / /gifts/group-card | 200 / 200 | 12/14 | 15/18 | 0 / 0 | 0 / 0 |
| /gifts/long-distance | /gifts/long-distance / /gifts/long-distance | 200 / 200 | 11/14 | 15/18 | 0 / 0 | 0 / 0 |
| /gifts/valentine | /gifts/valentine / /gifts/valentine | 200 / 200 | 12/14 | 15/18 | 0 / 0 | 0 / 0 |
| /grow | /grow / /grow | 200 / 200 | 12/35 | 12/35 | 0 / 0 | 0 / 0 |
| /jar | /jar / /jar | 200 / 200 | 12/40 | 12/40 | 0 / 0 | 0 / 0 |
| /join/audit-missing | /join/audit-missing / /join/audit-missing | 200 / 200 | 1/1 | 1/1 | 0 / 0 | 0 / 0 |
| /login | /login / /login | 200 / 200 | 3/9 | 3/9 | 0 / 0 | 0 / 0 |
| /missing | /missing / /missing | 404 / 404 | 0/0 | 0/0 | 0 / 0 | 0 / 0 |
| /my | /my / /my | 200 / 200 | 4/5 | 7/9 | 0 / 0 | 0 / 0 |
| /photobooth | /photobooth / /photobooth | 200 / 200 | 9/25 | 10/25 | 0 / 0 | 0 / 0 |
| /privacy | /privacy / /privacy | 200 / 200 | 11/11 | 14/15 | 0 / 0 | 0 / 0 |
| /snowglobe | /snowglobe / /snowglobe | 200 / 200 | 11/57 | 11/56 | 0 / 0 | 0 / 0 |
| /terms | /terms / /terms | 200 / 200 | 14/16 | 17/20 | 0 / 0 | 0 / 0 |

**กรณีเพิ่มเติม** ที่ 390px เมื่อ mock get_group ส่งชื่อ W × 60 ทั้ง bouquet, card, cake, crochet และ photobooth มี scrollWidth 512px หรือเกิน 122px และเมื่อ add_contribution คืน false บนช่อ พบ axe color-contrast 2.23:1 ที่ข้อความ 14px
