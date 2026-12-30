/**
 * The refund policy the owner approved on 30 December 2026. The Thai text is the agreed wording and
 * the English says the same thing, so change both together and only when the owner changes the terms.
 */
export const refundModified = "2026-12-30";

export const refund = {
  th: [
    "ทุกคนลองสร้างของขวัญด้วยแพ็กเกจฟรีได้ก่อนซื้อ โปรดตรวจชื่อ ข้อความ รูป และเวลาเปิดก่อนชำระเงิน",
    "แพ็กเกจแบบชำระเงินเป็นบริการดิจิทัลที่ทำเฉพาะบุคคล เมื่อปลดล็อกแล้วขอสงวนสิทธิ์ไม่คืนเงินในกรณีเปลี่ยนใจ กรอกข้อมูลผิด ลบของขวัญเอง ผู้รับไม่ได้เปิดลิงก์ หรือลิงก์หมดอายุตามแพ็กเกจ",
    "เราคืนเงินเมื่อโอนซ้ำ โอนเกิน (คืนเฉพาะส่วนที่ซ้ำหรือเกิน) หรือชำระแล้วแต่ของขวัญใช้งานไม่ได้เพราะระบบของเรา และเราแก้ไขไม่ได้ภายใน 3 วันทำการหลังได้รับข้อมูลครบ",
    "แจ้งปัญหาภายใน 7 วันนับจากวันชำระเงินหรือวันที่ตั้งให้เปิดของขวัญ แล้วแต่วันใดถึงทีหลัง พร้อมสลิปและเลขอ้างอิง",
    "เราจะแก้ไขหรือออกลิงก์ใหม่ให้ก่อน หากต้องคืนเงิน จะคืนไม่เกินยอดที่ชำระ ภายใน 15 วันหลังอนุมัติ",
    "หากพบสลิปปลอมหรือการใช้งานผิดข้อกำหนด เราอาจปฏิเสธคำขอ",
    "นโยบายนี้ไม่ตัดสิทธิของผู้บริโภคตามกฎหมาย",
  ],
  en: [
    "Everyone can try making a gift with the free package before buying. Please check the names, message, photos and opening time before you pay.",
    "Paid packages are personalized digital services. Once a package is unlocked, we reserve the right not to refund it if you change your mind, enter wrong details or delete the gift yourself, if the recipient does not open the link, or if the link ends as set out in the package.",
    "We refund you if you transferred twice or transferred too much (only the repeated or extra part), or if you paid but the gift does not work because of our system and we cannot fix it within 3 business days of receiving complete information.",
    "Report the problem within 7 days of the payment date or the date the gift was set to open, whichever is later, with your slip and reference number.",
    "We will first fix the gift or issue a new link. If a refund is due, it will not be more than the amount you paid, and we will send it within 15 days of approval.",
    "We may refuse a request if we find a fake slip or use that breaks our terms.",
    "This policy does not limit the rights consumers have by law.",
  ],
} as const;
