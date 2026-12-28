import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/** Supabase (database, auth, storage and realtime), taken from the public URL the browser already uses. */
function supabaseOrigins() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return { http: url.origin, ws: `${url.protocol === "https:" ? "wss" : "ws"}://${url.host}` };
  } catch {
    return { http: "https://*.supabase.co", ws: "wss://*.supabase.co" };
  }
}

const sb = supabaseOrigins();
// LINE Login, LIFF SDK (liff.init, shareTargetPicker sub-window) and the images LINE serves.
const line = {
  script: ["https://static.line-scdn.net", "https://liffsdk.line-scdn.net"],
  connect: ["https://api.line.me", "https://access.line.me", "https://liffsdk.line-scdn.net", "https://*.line-apps.com"],
  frame: ["https://liff.line.me", "https://liff-subwindow.line.me", "https://access.line.me"],
};
const turnstile = "https://challenges.cloudflare.com";
// Google Analytics, only when it is set up (components/Analytics)
const ga = process.env.NEXT_PUBLIC_GA_ID ? {
  script: " https://www.googletagmanager.com",
  img: " https://www.googletagmanager.com https://*.google-analytics.com",
  connect: " https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.google.com https://*.g.doubleclick.net",
  frame: " https://www.googletagmanager.com",
} : { script: "", img: "", connect: "", frame: "" };

/**
 * Report-Only for now: the browser blocks nothing, it reports what this policy WOULD block to /api/csp-report
 * (Vercel logs). Once the logs stay clean, including inside the LINE app, rename the header to
 * "Content-Security-Policy" to enforce it. 'unsafe-inline' is needed for Next.js' inline bootstrap scripts
 * without per-request nonces (which would make every page dynamic).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} ${turnstile} ${line.script.join(" ")}${ga.script}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${sb.http} https://*.line-scdn.net${ga.img}`,
  `media-src 'self' data: blob: ${sb.http}`,
  "font-src 'self' data:",
  `connect-src 'self' data: blob: ${sb.http} ${sb.ws} ${turnstile} ${line.connect.join(" ")}${ga.connect}`,
  `frame-src ${turnstile} ${line.frame.join(" ")}${ga.frame}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // report-uri only: when report-to is also present Chrome switches to the batched Reporting API, which
  // delivered nothing in testing; report-uri posts each violation right away and Safari/LINE support it too.
  "report-uri /api/csp-report",
].join("; ");

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Gift links (/g/<slug>) are private: other sites only ever see our origin, never the path.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Camera and microphone are used by selfies, the photobooth, voice notes and blowing out candles; nothing else.
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), display-capture=(), browsing-topics=()",
  },
  // Enforced now: the parts of the policy that cannot affect LINE, Turnstile or our own scripts.
  { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'" },
  { key: "Content-Security-Policy-Report-Only", value: csp },
];

const nextConfig: NextConfig = {
  async headers() {
    const headers = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/api/:path*", headers },
      { source: "/:path*", has: [{ type: "query", key: "edit" }], headers },
    ];
  },
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
