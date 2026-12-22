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
  countdown: ["มานับถอยหลังด้วยกัน 🎆", "เข้าห้องรอก่อนเวลา แล้วดูพลุของทุกคนพร้อมกัน"],
};
const GIFT_DEFAULT: [string, string] = ["มีของขวัญมาให้ 🎁", "แตะเพื่อเปิดของขวัญ"];

const JOIN_COPY: Record<string, [title: string, line: string]> = {
  card: ["มาเซ็นการ์ดอวยพรด้วยกัน ✍️", "เขียนคำอวยพรสั้น ๆ ลงท้ายการ์ดใบเดียวกัน"],
  photobooth: ["มาถ่ายรูปลงแถบเดียวกันนะ 📸", "เลือกช่องว่างบนแถบรูป แล้วถ่ายรูปของคุณลงไป"],
  cake: ["มาปักเทียนบนเค้กด้วยกัน 🕯️", "ปักเทียนของคุณ 1 เล่ม พร้อมคำอวยพร"],
  crochet: ["มาถักตุ๊กตาจิ๋วไปนั่งข้าง ๆ กัน 🧶", "เลือกตุ๊กตาตัวเล็กของคุณพร้อมข้อความ"],
  countdown: ["มานับถอยหลังด้วยกัน 🎆", "เขียนคำอวยพรสั้น ๆ แล้วดูมันกลายเป็นพลุตอนถึงเวลา"],
};
const JOIN_DEFAULT: [string, string] = ["มาช่วยกันใส่ดอกไม้ในช่อนี้ 💐", "เลือกดอกไม้ของคุณหนึ่งดอก พร้อมเขียนข้อความถึงเขา"];

/** Gift types that have their own hero image in public/line/. */
const HERO_TYPES = new Set(["bouquet", "cake", "crochet", "photobooth", "ask", "card", "jar", "grow", "snowglobe", "christmas", "countdown"]);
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
  /** site origin: when given, the picture gets the animated sparkle + bouncing gift layers (public/line/fx-*.png) */
  fxBase?: string;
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

/**
 * The card picture. With `fxBase` it is a box: the still picture, a transparent APNG of twinkling sparkles over it
 * and a small bouncing gift badge in the corner (both well under LINE's 300 KB limit for animated images; LINE
 * shows the still frame where auto-play is off). Flex images are capped at 1024 px, hence the 1000×650 pictures.
 */
export function heroBlock(heroUrl: string, openUrl: string, label: string, fxBase?: string, aspectRatio = "20:13") {
  const action = { type: "uri", label, uri: openUrl };
  const still = { type: "image", url: heroUrl, size: "full", aspectRatio, aspectMode: "cover" };
  if (!fxBase) return { ...still, action };
  const fx = (name: string) => `${fxBase.replace(/\/$/, "")}/line/${name}`;
  return {
    type: "box",
    layout: "vertical",
    paddingAll: "0px",
    action,
    contents: [
      still,
      {
        type: "box", layout: "vertical", position: "absolute", offsetTop: "0px", offsetStart: "0px", width: "100%", height: "100%",
        contents: [{ type: "image", url: fx("fx-sparkle.png"), animated: true, size: "full", aspectRatio, aspectMode: "cover" }],
      },
      {
        type: "box", layout: "vertical", position: "absolute", offsetBottom: "4px", offsetEnd: "6px", width: "76px", height: "76px",
        contents: [{ type: "image", url: fx("fx-bounce.png"), animated: true, size: "full", aspectRatio: "1:1", aspectMode: "fit" }],
      },
    ],
  };
}

export function buildGiftCard(input: CardInput) {
  const join = input.kind === "join";
  const [title, line] = join ? (JOIN_COPY[input.type] ?? JOIN_DEFAULT) : (GIFT_COPY[input.type] ?? GIFT_DEFAULT);
  const sender = clean(input.sender);
  const recipient = clean(input.recipient);
  const when = input.unlockAt ? bangkokTime(input.unlockAt) : "";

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
        hero: heroBlock(input.heroUrl, input.openUrl, "เปิด", input.fxBase),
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
            ...(when ? [text(`${input.type === "countdown" ? "เริ่ม" : "เปิดได้"} ${when}`, { size: "sm", color: PINK_DEEP, weight: "bold" })] : []),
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

/* ------------------------------------------------------------------ reply cards (recipient → sender) */

export type ReplyKind = "opened" | "yes" | "blown" | "letters";
export const REPLY_KINDS: ReplyKind[] = ["opened", "yes", "blown", "letters"];

const GIFT_NAME: Record<string, string> = {
  bouquet: "ช่อดอกไม้", cake: "เค้ก", crochet: "ตุ๊กตาถัก", photobooth: "แถบรูป", ask: "หนังสือเล่มเล็ก",
  card: "การ์ดอวยพร", jar: "ขวดโหลจดหมาย", grow: "ต้นไม้", snowglobe: "ลูกแก้วหิมะ", christmas: "ต้นคริสต์มาส", countdown: "พลุ",
};

const REPLY_COPY: Record<ReplyKind, [title: string, line: (gift: string) => string]> = {
  opened: ["เปิดของขวัญแล้ว 💌", (g) => `ขอบคุณสำหรับ${g}นะ`],
  yes: ["ตอบ YES แล้ว 💖", () => "ตกลง! แล้วเจอกันนะ"],
  blown: ["เป่าเทียนแล้ว 🎂", () => "อธิษฐานเรียบร้อย ขอบคุณสำหรับเค้กนะ"],
  letters: ["เปิดจดหมายแล้ว ⭐", () => "อ่านจดหมายในขวดโหลแล้วนะ"],
};

export interface ReplyInput {
  kind: ReplyKind;
  type: string;
  /** the recipient, who sends this card */
  from?: string | null;
  /** the original sender, who receives it */
  to?: string | null;
  /** the thank-you note the recipient wrote, if any */
  message?: string | null;
  /** up to 3 short lines: ticket date/place, letters read… */
  details?: string[];
  openUrl: string;
  heroUrl: string;
  fxBase?: string;
}

export function buildReplyCard(input: ReplyInput) {
  const [title, line] = REPLY_COPY[input.kind] ?? REPLY_COPY.opened;
  const from = clean(input.from);
  const to = clean(input.to);
  const message = clean(input.message, 200);
  const details = (input.details ?? []).map((d) => clean(d, 80)).filter(Boolean).slice(0, 3);

  const body: object[] = [
    text("presentmellow", { size: "xs", color: PINK_DEEP, weight: "bold" }),
    text(title, { size: "xl", color: INK, weight: "bold" }),
  ];
  if (to) body.push(text(`ถึง ${to}`, { size: "sm", color: INK, weight: "bold" }));
  if (from) body.push(text(`จาก ${from}`, { size: "sm", color: INK_SOFT }));
  body.push(text(line(GIFT_NAME[input.type] ?? "ของขวัญ"), { size: "sm", color: INK_SOFT, margin: "md" }));
  if (details.length) {
    body.push({
      type: "box",
      layout: "vertical",
      spacing: "xs",
      margin: "md",
      paddingAll: "12px",
      cornerRadius: "12px",
      backgroundColor: "#ffffff",
      borderColor: "#e7deff",
      borderWidth: "2px",
      contents: details.map((d) => text(d, { size: "sm", color: INK })),
    });
  }
  if (message) {
    body.push({
      type: "box",
      layout: "vertical",
      margin: "md",
      paddingAll: "12px",
      cornerRadius: "12px",
      backgroundColor: "#ffd9e2",
      contents: [text(`“${message}”`, { size: "sm", color: INK })],
    });
  }

  const altText = clean(`${title}${from ? ` — ${from}` : ""}${message ? `: ${message}` : ""}`, 380);
  return {
    title,
    message: {
      type: "flex",
      altText,
      contents: {
        type: "bubble",
        size: "mega",
        hero: heroBlock(input.heroUrl, input.openUrl, "ดูของขวัญ", input.fxBase),
        body: { type: "box", layout: "vertical", spacing: "sm", paddingAll: "20px", backgroundColor: PAPER, contents: body },
        footer: {
          type: "box",
          layout: "vertical",
          paddingAll: "16px",
          paddingTop: "0px",
          backgroundColor: PAPER,
          contents: [{ type: "button", style: "primary", color: INK, height: "md", action: { type: "uri", label: "ดูของขวัญอีกครั้ง 🎁", uri: input.openUrl } }],
        },
      },
    },
  };
}

/* ------------------------------------------------------------------ photobooth: strip picture / swipeable photos */

type GiftCardMessage = ReturnType<typeof buildGiftCard>["message"];

/** The whole strip as a picture in the chat, followed by the gift card (picker allows up to 5 messages). */
export function buildStripMessages(card: GiftCardMessage, strip: string, preview: string): object[] {
  return [{ type: "image", originalContentUrl: strip, previewImageUrl: preview }, card];
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** One swipeable message: the gift card first, then one bubble per photo (a carousel holds at most 12 bubbles). */
export function buildPhotoCarousel(card: GiftCardMessage, photos: { url: string; w: number; h: number }[], openUrl: string, sender?: string | null) {
  const shots = photos.slice(0, 11);
  const bubbles = shots.map((p, i) => {
    const g = gcd(p.w, p.h) || 1;
    // Flex allows a height of at most 3× the width
    const ratio = p.h > p.w * 3 ? "1:3" : `${p.w / g}:${p.h / g}`;
    return {
      type: "bubble",
      size: "mega",
      hero: { type: "image", url: p.url, size: "full", aspectRatio: ratio, aspectMode: "cover", action: { type: "uri", label: "เปิด", uri: openUrl } },
      body: {
        type: "box", layout: "vertical", paddingAll: "12px", backgroundColor: PAPER,
        contents: [text(`📸 ${i + 1}/${shots.length}`, { size: "xs", color: INK_SOFT, align: "center" })],
      },
    };
  });
  const from = clean(sender);
  return {
    type: "flex",
    altText: clean(`📸 รูปจากโฟโต้บูธ${from ? ` จาก ${from}` : ""} — เลื่อนดูได้เลย`, 380),
    contents: { type: "carousel", contents: [card.contents, ...bubbles] },
  };
}
