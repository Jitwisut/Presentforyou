// What Google Analytics may see: never a gift link, an id or a private page, on the pages of today and the ones added later.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import "./ts-imports.mjs";

process.env.NEXT_PUBLIC_GA_ID = " G-ABC123 ";
const A = await import("../src/lib/analytics.ts");
const { catalog, tools } = await import("../src/lib/seo/catalog.ts");
const { enPath, isEnglish } = await import("../src/lib/lang.ts");
assert.equal(A.GA_ID, "G-ABC123");
process.env.NEXT_PUBLIC_GA_ID = "AW-123";
assert.equal((await import("../src/lib/analytics.ts?ads")).GA_ID, "", "only a GA4 measurement ID turns analytics on");

// The English pages are public too. A route like /en/[tool] counts only while a listed English address uses it.
const english = Object.keys(catalog).map(enPath).filter(Boolean);
assert(english.length > 20);
const inEnglish = (page) => english.some((path) => new RegExp(`^${page.replace(/\[[^\]]+\]/g, "[^/]+")}$`).test(path));

// Every page is either in the public catalog or private. A new page fails here until someone decides which.
const app = new URL("../src/app/", import.meta.url);
const pages = readdirSync(app, { recursive: true }).map(String).filter((f) => /(^|\/)page\.tsx$/.test(f))
  .map((f) => "/" + f.replace(/\/?page\.tsx$/, "").replace(/\([^)]*\)\//g, "").replace(/\/?\([^)]*\)$/, ""));
assert(pages.length > 35);
for (const page of pages) {
  const listed = isEnglish(page) ? inEnglish(page) : page in catalog || ["/gifts/[slug]", "/wishes/[slug]"].includes(page);
  assert.notEqual(listed, A.isPrivate(page), `${page}: add it to PRIVATE in src/lib/analytics.ts, or to the public catalog (ENGLISH in src/lib/lang.ts for /en)`);
}
for (const path of [...Object.keys(catalog), ...english]) assert(!A.isPrivate(path), path);
for (const path of ["/g/abc", "/join/abc", "/kitchen/abc", "/windows/abc", "/my", "/dates", "/line/share", "/admin/orders", "/auth/callback"]) assert(A.isPrivate(path), path);
assert(!A.isPrivate("/gifts") && !A.isPrivate("/grow"));
for (const tool of tools) assert(A.BUILDERS.test("/" + tool), tool);
assert(!A.BUILDERS.test("/cake/showcase"));

const site = "https://www.presentmellow.com";
assert.equal(A.cleanUrl(site + "/g/secret?gclid=1#x"), site + "/private");
assert.equal(A.cleanUrl(site + "/card?edit=1234&gclid=abc&utm_source=line&from=gift&liff.state=%2Fg%2Fsecret#step-2"), site + "/card?gclid=abc&utm_source=line&from=gift");
assert.equal(A.cleanUrl(site + "/"), site + "/");
assert.equal(A.cleanUrl(site + "/card?start=valentine&edit=1"), site + "/card?start=valentine");
assert.equal(A.cleanUrl(site + "/en/bouquet?utm_source=line"), site + "/en/bouquet?utm_source=line");

const sent = [];
globalThis.location = { pathname: "/card" };
globalThis.window = {};
A.track("share");
window.gtag = (...args) => sent.push(args);
A.trackGiftCreated({ id: "secret", type: "card", package: "lover", slug: "secret" });
A.trackGiftCreated({ id: "secret", type: "card", package: "lover" });
A.trackGiftCreated({ id: "secret2", type: "jar" });
location.pathname = "/g/secret";
A.track("share", { method: "line_card" });
assert.deepEqual(sent, [["event", "gift_created", { gift_type: "card", plan: "lover" }], ["event", "gift_created", { gift_type: "jar", plan: "starter" }]]);
console.log("PASS analytics pages, addresses and events");
