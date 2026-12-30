/** The messages our LINE Official Account sends to a signed-in user. Pure: no I/O. */

export interface Notice {
  kind: "opened" | "react" | "reply" | "yes" | "date";
  recipient_name: string | null;
  title: string | null;
  on_date: string | null;
  days_left: number | null;
}

const INK = "#3b2f4a";
const INK_SOFT = "#665977";
const PAPER = "#fff9f4";
const PINK_DEEP = "#d9668f";

const clean = (s: string | null, max = 60) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const thaiDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("th-TH", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

/** What it says. The reply itself is left out: it is private, and phones show LINE messages on the lock screen. */
export function noticeText(n: Notice) {
  if (n.kind === "date") {
    const when = n.days_left === 0 ? "วันนี้" : n.days_left === 1 ? "พรุ่งนี้" : `อีก ${n.days_left} วัน`;
    return { title: `${when} ${clean(n.title)}`, line: `${thaiDay(n.on_date!)} ยังมีเวลาเตรียมของขวัญนะ`, button: "เลือกของขวัญ" };
  }
  const who = clean(n.recipient_name, 40) || "ผู้รับ";
  const title = {
    opened: `${who} เปิดของขวัญแล้ว`,
    react: `${who} ส่งความรู้สึกกลับมา`,
    reply: `${who} เขียนข้อความตอบกลับ`,
    yes: `${who} ตอบคำถามของคุณแล้ว`,
  }[n.kind];
  return { title, line: n.kind === "opened" ? "ดูเวลาเปิดและคำตอบได้ในของขวัญของฉัน" : "เปิดอ่านได้ในของขวัญของฉัน", button: "ของขวัญของฉัน" };
}

export function buildNotice(n: Notice, link: (path: string) => string) {
  const { title, line, button } = noticeText(n);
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
          { type: "button", style: "primary", color: INK, height: "sm", action: { type: "uri", label: button, uri: link(n.kind === "date" ? "/gifts" : "/my") } },
          { type: "button", style: "link", color: INK_SOFT, height: "sm", action: { type: "uri", label: "ตั้งค่าการแจ้งเตือน", uri: link("/dates") } },
        ],
      },
    },
  };
}
