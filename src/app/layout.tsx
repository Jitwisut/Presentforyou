import type { Metadata, Viewport } from "next";
import { Caveat, Chonburi, IBM_Plex_Sans_Thai_Looped, Itim, Mali, Pacifico, Share_Tech_Mono, Sriracha } from "next/font/google";
import "./globals.css";

const display = Mali({ variable: "--font-display", subsets: ["thai", "latin"], weight: ["500", "600", "700"] });
const body = IBM_Plex_Sans_Thai_Looped({ variable: "--font-body", subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });
// photobooth caption / stamp fonts (preload off: only needed once the editor opens)
const itim = Itim({ variable: "--font-itim", subsets: ["thai", "latin"], weight: "400", preload: false });
const sriracha = Sriracha({ variable: "--font-sriracha", subsets: ["thai", "latin"], weight: "400", preload: false });
const chonburi = Chonburi({ variable: "--font-chonburi", subsets: ["thai", "latin"], weight: "400", preload: false });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: "700", preload: false });
const pacifico = Pacifico({ variable: "--font-pacifico", subsets: ["latin"], weight: "400", preload: false });
const mono = Share_Tech_Mono({ variable: "--font-mono", subsets: ["latin"], weight: "400", preload: false });

export const metadata: Metadata = {
  title: "presentforyou — ของขวัญที่ทำเองกับมือ ส่งเป็นลิงก์",
  description: "จัดช่อดอกไม้ 3D แต่งเค้ก ถักตุ๊กตา ถ่ายโฟโต้บูธ แล้วส่งเป็นลิงก์หรือ QR ให้คนที่คุณรัก ผู้รับตอบกลับได้ ตั้งเวลาส่งได้ ชวนเพื่อนช่วยกันทำได้",
};

export const viewport: Viewport = {
  themeColor: "#fff9f4",
  width: "device-width",
  initialScale: 1,
};

const fontVars = [display, body, itim, sriracha, chonburi, caveat, pacifico, mono].map((f) => f.variable).join(" ");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${fontVars} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
