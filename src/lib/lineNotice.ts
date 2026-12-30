import { pushWords } from "./pushWords";

/** The messages our LINE Official Account sends to a signed-in user. Pure: no I/O. */

export interface Notice {
  kind: "opened" | "react" | "reply" | "yes" | "date";
  days: number | null;
}

const INK = "#3b2f4a";
const INK_SOFT = "#665977";
const PAPER = "#fff9f4";
const PINK_DEEP = "#d9668f";

/** Same rule and nearly the same words as lib/pushWords: a locked phone shows them, so no names and nothing from the gift. */
export function noticeText({ kind, days }: Notice) {
  if (kind === "date") {
    const { title } = pushWords.date(days ?? 1);
    return { title, line: "ยังมีเวลาเตรียมของขวัญนะ", button: "เลือกของขวัญ", path: "/gifts" };
  }
  const title = kind === "opened" ? pushWords.opened().title
    : kind === "react" ? "มีคนส่งความรู้สึกกลับมา"
    : kind === "yes" ? "มีคนตอบคำถามในหนังสือของคุณแล้ว"
    : pushWords.reply().title;
  return { title, line: "เปิดดูได้ในของขวัญของฉัน", button: "ของขวัญของฉัน", path: "/my" };
}

export function buildNotice(n: Notice, link: (path: string) => string) {
  const { title, line, button, path } = noticeText(n);
  const text = (value: string, extra: object) => ({ type: "text", text: value, wrap: true, ...extra });
  return {
    type: "flex",
    altText: title,
    contents: {
      type: "bubble",
      size: "kilo",
      body: {
        type: "box", layout: "vertical", spacing: "sm", paddingAll: "20px", backgroundColor: PAPER,
        contents: [
          text("presentmellow", { size: "xs", color: PINK_DEEP, weight: "bold" }),
          text(title, { size: "lg", color: INK, weight: "bold" }),
          text(line, { size: "sm", color: INK_SOFT }),
        ],
      },
      footer: {
        type: "box", layout: "vertical", spacing: "xs", paddingAll: "16px", paddingTop: "0px", backgroundColor: PAPER,
        contents: [
          { type: "button", style: "primary", color: INK, height: "sm", action: { type: "uri", label: button, uri: link(path) } },
          { type: "button", style: "link", color: INK_SOFT, height: "sm", action: { type: "uri", label: "ตั้งค่าการแจ้งเตือน", uri: link("/my") } },
        ],
      },
    },
  };
}
