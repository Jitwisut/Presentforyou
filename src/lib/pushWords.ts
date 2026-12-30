/**
 * Every notification the site can send. They show on a locked phone that somebody else may be looking at,
 * so none names a person, a gift, a message or the kind of day that is coming.
 */
export interface PushMessage { title: string; body: string; url: string; tag: string }

export const pushWords = {
  opened: (): PushMessage => ({ title: "มีคนเปิดของขวัญของคุณแล้ว", body: "แตะเพื่อดูในของขวัญของฉัน", url: "/my", tag: "opened" }),
  reply: (): PushMessage => ({ title: "มีข้อความตอบกลับใหม่", body: "แตะเพื่ออ่านในของขวัญของฉัน", url: "/my", tag: "reply" }),
  water: (slug: string, trees: number): PushMessage => ({
    title: "วันนี้ต้นไม้ยังรอน้ำอยู่",
    body: "รดได้ถึงเที่ยงคืน ต้นไม้จะโตเมื่อรดครบทั้งสองคนในวันเดียวกัน",
    url: trees === 1 ? `/g/${slug}` : "/my",
    tag: "water",
  }),
  date: (days: number): PushMessage => ({
    title: days === 1 ? "พรุ่งนี้เป็นวันสำคัญที่คุณจดไว้" : `อีก ${days} วันถึงวันสำคัญที่คุณจดไว้`,
    body: "แตะเพื่อเลือกของขวัญชิ้นใหม่",
    url: "/#products",
    tag: "date",
  }),
};
