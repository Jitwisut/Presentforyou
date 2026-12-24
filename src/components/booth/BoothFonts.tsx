import { Caveat, Chonburi, Itim, Pacifico, Share_Tech_Mono, Sriracha } from "next/font/google";

// photobooth caption / stamp fonts (preload off: only needed once the editor opens)
const itim = Itim({ variable: "--font-itim", subsets: ["thai", "latin"], weight: "400", preload: false });
const sriracha = Sriracha({ variable: "--font-sriracha", subsets: ["thai", "latin"], weight: "400", preload: false });
const chonburi = Chonburi({ variable: "--font-chonburi", subsets: ["thai", "latin"], weight: "400", preload: false });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: "700", preload: false });
const pacifico = Pacifico({ variable: "--font-pacifico", subsets: ["latin"], weight: "400", preload: false });
const mono = Share_Tech_Mono({ variable: "--font-mono", subsets: ["latin"], weight: "400", preload: false });

const vars = [itim, sriracha, chonburi, caveat, pacifico, mono].map(f => f.variable).join(" ");

export default function BoothFonts({ children }: { children: React.ReactNode }) {
  return <div data-booth-fonts className={`contents ${vars}`}>{children}</div>;
}
