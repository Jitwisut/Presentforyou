import type { Metadata, Viewport } from "next";
import { Caveat, Chonburi, IBM_Plex_Sans_Thai_Looped, Itim, Mali, Pacifico, Share_Tech_Mono, Sriracha } from "next/font/google";
import { ConnectionStatus } from "@/components/Recovery";
import "./globals.css";
import LiffBridge from "@/components/line/LiffBridge";
import FreeModeBanner from "@/components/FreeModeBanner";
import ErrorReporter from "@/components/ErrorReporter";

const display = Mali({ variable: "--font-display", subsets: ["thai"], weight: ["500", "600", "700"] });
const body = IBM_Plex_Sans_Thai_Looped({ variable: "--font-body", subsets: ["thai"], weight: ["400", "500", "600", "700"] });
// photobooth caption / stamp fonts (preload off: only needed once the editor opens)
const itim = Itim({ variable: "--font-itim", subsets: ["thai", "latin"], weight: "400", preload: false });
const sriracha = Sriracha({ variable: "--font-sriracha", subsets: ["thai", "latin"], weight: "400", preload: false });
const chonburi = Chonburi({ variable: "--font-chonburi", subsets: ["thai", "latin"], weight: "400", preload: false });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: "700", preload: false });
const pacifico = Pacifico({ variable: "--font-pacifico", subsets: ["latin"], weight: "400", preload: false });
const mono = Share_Tech_Mono({ variable: "--font-mono", subsets: ["latin"], weight: "400", preload: false });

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

const fontVars = [display, body, itim, sriracha, chonburi, caveat, pacifico, mono].map((f) => f.variable).join(" ");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th-TH" className={`${fontVars} h-full antialiased`}>
      <body className="min-h-full flex flex-col"><ConnectionStatus /><FreeModeBanner />{children}<LiffBridge /><ErrorReporter /></body>
    </html>
  );
}
