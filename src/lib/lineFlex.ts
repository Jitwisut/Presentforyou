/** LINE Flex Message "gift card" sent through the share target picker. Pure: no I/O, safe on server and client. */

const INK = "#3b2f4a";
const INK_SOFT = "#665977";
const PAPER = "#fff9f4";
const PINK_DEEP = "#d9668f";

const GIFT_COPY: Record<string, [title: string, line: string]> = {
  bouquet: ["มีช่อดอกไม้มาส่ง 💐", "แตะเพื่อเปิดดูช่อดอกไม้และข้อความ"],
  cake: ["มีเค้กมาส่ง 🎂", "อธิษฐานแล้วเป่าเทียนนะ"],
  crochet: ["มีตุ๊กตาถักมาให้ 🧸", "เปิดดูแล้วลองบีบมันนะ"],
  photobooth: ["มีแถบรูปมาให้ 📸", "เปิดดูรูปที่ถ่ายไว้ให้"],
  ask: ["มีหนังสือเล่มเล็กมาให้ 💌", "เปิดอ่านทีละหน้านะ"],
  card: ["มีการ์ดอวยพรมาส่ง ✉️", "เปิดการ์ดดูข้างในนะ"],
  jar: ["มีขวดโหลจดหมายมาส่ง ⭐", "เลือกเปิดใบที่ตรงกับความรู้สึกนะ"],
  grow: ["มีต้นไม้ให้ช่วยกันดูแล 🌱", "รดน้ำด้วยกันทุกวัน ครบ 7 วันจะออกดอก"],
  snowglobe: ["มีลูกแก้วหิมะมาส่ง ❄️", "เขย่าให้หิมะฟุ้ง แล้วเปิดข้อความลับ"],
  christmas: ["มีต้นคริสต์มาสมาส่ง 🎄", "เปิดดูของขวัญใต้ต้นไม้"],
};
const GIFT_DEFAULT: [string, string] = ["มีของขวัญมาให้ 🎁", "แตะเพื่อเปิดของขวัญ"];

const JOIN_COPY: Record<string, [title: string, line: string]> = {
  card: ["มาเซ็นการ์ดอวยพรด้วยกัน ✍️", "เขียนคำอวยพรสั้น ๆ ลงท้ายการ์ดใบเดียวกัน"],
  photobooth: ["มาถ่ายรูปลงแถบเดียวกันนะ 📸", "เลือกช่องว่างบนแถบรูป แล้วถ่ายรูปของคุณลงไป"],
  cake: ["มาปักเทียนบนเค้กด้วยกัน 🕯️", "ปักเทียนของคุณ 1 เล่ม พร้อมคำอวยพร"],
  crochet: ["มาถักตุ๊กตาจิ๋วไปนั่งข้าง ๆ กัน 🧶", "เลือกตุ๊กตาตัวเล็กของคุณพร้อมข้อความ"],
};
const JOIN_DEFAULT: [string, string] = ["มาช่วยกันใส่ดอกไม้ในช่อนี้ 💐", "เลือกดอกไม้ของคุณหนึ่งดอก พร้อมเขียนข้อความถึงเขา"];

/** Gift types that have their own hero image in public/line/. */
const HERO_TYPES = new Set(["bouquet", "cake", "crochet", "photobooth", "ask", "card", "jar", "grow", "snowglobe", "christmas"]);
export const heroPath = (type: string) => `/line/${HERO_TYPES.has(type) ? type : "gift"}.jpg`;

export interface CardInput {
  kind: "gift" | "join";
  type: string;
  sender?: string | null;
  recipient?: string | null;
  /** where the button and picture lead (a liff.line.me link when LIFF is on) */
  openUrl: string;
  /** absolute https URL of a JPEG/PNG */
  heroUrl: string;
  /** a gift that cannot be opened yet: when it unlocks (ISO) */
  unlockAt?: string | null;
}

/** Names come from senders, so trim, flatten line breaks and cap them before they go into the card. */
const clean = (s: string | null | undefined, max = 40) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const bangkokTime = (iso: string) => {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  return d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const text = (t: string, extra: object = {}) => ({ type: "text", text: t, wrap: true, ...extra });

export function buildGiftCard(input: CardInput) {
  const join = input.kind === "join";
  const [title, line] = join ? (JOIN_COPY[input.type] ?? JOIN_DEFAULT) : (GIFT_COPY[input.type] ?? GIFT_DEFAULT);
  const sender = clean(input.sender);
  const recipient = clean(input.recipient);
  const when = !join && input.unlockAt ? bangkokTime(input.unlockAt) : "";

  const people: object[] = [];
  if (join) {
    if (recipient) people.push(text(`ของขวัญให้ ${recipient}`, { size: "sm", color: INK, weight: "bold" }));
    if (sender) people.push(text(`${sender} ชวนคุณมาร่วมด้วย`, { size: "sm", color: INK_SOFT }));
  } else {
    if (recipient) people.push(text(`ถึง ${recipient}`, { size: "sm", color: INK, weight: "bold" }));
    if (sender) people.push(text(`จาก ${sender}`, { size: "sm", color: INK_SOFT }));
  }

  const button = join ? "ร่วมด้วย ✨" : when ? "ดูนับถอยหลัง ⏳" : "เปิดของขวัญ 🎁";
  const altText = clean(
    join
      ? `${sender || "เพื่อน"} ชวนมาร่วมทำของขวัญ${recipient ? `ให้ ${recipient}` : ""} — presentmellow`
      : `${title}${sender ? ` จาก ${sender}` : ""} — แตะเพื่อเปิด`,
    380,
  );

  return {
    title,
    message: {
      type: "flex",
      altText,
      contents: {
        type: "bubble",
        size: "mega",
        hero: {
          type: "image",
          url: input.heroUrl,
          size: "full",
          aspectRatio: "20:13",
          aspectMode: "cover",
          action: { type: "uri", label: "เปิด", uri: input.openUrl },
        },
        body: {
          type: "box",
          layout: "vertical",
          spacing: "sm",
          paddingAll: "20px",
          backgroundColor: PAPER,
          contents: [
            text("presentmellow", { size: "xs", color: PINK_DEEP, weight: "bold" }),
            text(title, { size: "xl", color: INK, weight: "bold" }),
            ...people,
            text(line, { size: "sm", color: INK_SOFT, margin: "md" }),
            ...(when ? [text(`เปิดได้ ${when}`, { size: "sm", color: PINK_DEEP, weight: "bold" })] : []),
          ],
        },
        footer: {
          type: "box",
          layout: "vertical",
          paddingAll: "16px",
          paddingTop: "0px",
          backgroundColor: PAPER,
          contents: [{ type: "button", style: "primary", color: INK, height: "md", action: { type: "uri", label: button, uri: input.openUrl } }],
        },
      },
    },
  };
}
