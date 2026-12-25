import ConfirmModal from "@/components/ConfirmModal";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai_Looped, Mali } from "next/font/google";
import { ConnectionStatus } from "@/components/Recovery";
import "./globals.css";
import LiffBridge from "@/components/line/LiffBridge";
import FreeModeBanner from "@/components/FreeModeBanner";
import ErrorReporter from "@/components/ErrorReporter";
import Analytics from "@/components/Analytics";

const display = Mali({ variable: "--font-display", subsets: ["thai"], weight: ["500", "600", "700"] });
const body = IBM_Plex_Sans_Thai_Looped({ variable: "--font-body", subsets: ["thai"], weight: ["400", "500", "600", "700"] });
// DO NOT REMOVE: Google Search Console site-verification tag
// (<meta name="google-site-verification" content="vbT2fdG4X9GeREaXb4viZPYrd5k2bLxdJB7Yvo-ff6U" />).
// Removing it un-verifies site ownership. Page-level `metadata` exports must not override `verification`.
export const metadata: Metadata = {
  verification: { google: "vbT2fdG4X9GeREaXb4viZPYrd5k2bLxdJB7Yvo-ff6U" },
};

export const viewport: Viewport = {
  themeColor: "#fff9f4",
  width: "device-width",
  initialScale: 1,
};

const fontVars = [display, body].map((f) => f.variable).join(" ");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th-TH" className={`${fontVars} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a className="skip-link" href="#main-content">ข้ามไปยังเนื้อหาหลัก</a>
        <ConnectionStatus /><FreeModeBanner />{children}<LiffBridge /><Analytics /><ErrorReporter />
        <ConfirmModal />
      </body>
    </html>
  );
}
