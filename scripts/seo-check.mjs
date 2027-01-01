// Run against a production build started with the same SITE_URL.
import assert from "node:assert/strict";

const base = process.argv[2] ?? "http://localhost:3000";
const configured = process.env.SITE_URL?.trim();
const origin = configured && new URL(configured).origin !== "https://presentmellow.com"
  ? new URL(configured).origin : "https://www.presentmellow.com";
const unescape = text => text.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
const get = async (path, code = 200) => {
  const response = await fetch(new URL(path, base), { redirect: "manual", headers: { "user-agent": "Googlebot" } });
  assert.equal(response.status, code, path);
  return { headers: response.headers, body: await response.text() };
};
const pricing = await fetch(new URL("/api/site", base));
const free = pricing.ok ? (await pricing.json()).free : null;
const { body: robots } = await get("/robots.txt");
const { body: sitemap } = await get("/sitemap.xml");
const { body: llms } = await get("/llms.txt");
const { body: llmsFull } = await get("/llms-full.txt");
for (const agent of ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "ClaudeBot", "Applebot"]) {
  assert.ok(robots.includes("User-Agent: " + agent), agent);
}
assert.ok(llms.includes(origin + "/llms-full.txt"), "llms.txt should reference llms-full.txt");
assert.ok(llms.includes("https://www.instagram.com/presentmellow/"), "llms.txt should include Instagram profile");
assert.ok(llmsFull.includes("https://www.instagram.com/presentmellow/"), "llms-full.txt should include Instagram profile");
assert.ok(llmsFull.includes("/grow") && llmsFull.includes("/countdown") && llmsFull.includes("/wishes/new-year"), "llms-full.txt should cover grow and wishes");

const routes = [...llms.matchAll(/^[-] \[.+?\]\(([^)]+)\)/gm)].map(m => m[1]);
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const reviews = origin + "/reviews"; // in the sitemap only while there are published reviews
const urls = listed.filter(url => url !== reviews);
assert.equal(routes.length, 60); // 36 Thai + 24 English
assert.equal(new Set(routes).size, routes.length);
assert.deepEqual(urls, routes);
assert.ok(robots.includes("Allow: /api/site"), "Google needs the price switch to render the packages");
assert.ok(robots.includes("Sitemap: " + origin + "/sitemap.xml"));
assert.equal((sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) ?? []).length, listed.length);

const titles = new Set(), descriptions = new Set();
const links = new Map();
const shareImages = new Set();
let pairs = 0, questions = 0, editors = 0, howtos = 0, lists = 0;

for (const url of routes) {
  const path = new URL(url, base).pathname;
  assert.equal(url, origin + path);
  assert.doesNotMatch(path, /^\/(?:my|g|join|api|admin)(?:\/|$)/);
  const { body, headers } = await get(path);
  const html = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  assert.equal(headers.has("x-robots-tag"), false, path);
  assert.doesNotMatch(html, /noindex|TODO_SEO_DATA/);
  const english = path === "/en" || path.startsWith("/en/");
  assert.match(html, /<html lang="th-TH"/);
  assert.equal(html.includes('<div lang="en"'), english, path + " language");
  for (const tag of ["h1", "main", "title"]) {
    assert.equal(html.match(new RegExp("<" + tag + "\\b", "g"))?.length, 1, path + " " + tag);
  }
  const h1Tag = html.match(/<h1\b[^>]*>/)?.[0] ?? "";
  assert.doesNotMatch(h1Tag, /sr-only/, path + " h1 should be visible");

  const title = unescape(html.match(/<title>(.*?)<\/title>/)?.[1] ?? "");
  const description = unescape(html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "");
  assert.ok(title.length >= (english ? 40 : 50) && title.length <= 60 && !titles.has(title), path + " title (" + title.length + ")");
  assert.ok(description.length >= 140 && description.length <= 160 && !descriptions.has(description), path + " description (" + description.length + ")");

  const keyword = { "/": "ส่งของขวัญออนไลน์", "/bouquet": "ส่งดอกไม้ออนไลน์", "/gifts/valentine": "วาเลนไทน์ออนไลน์" }[path];
  if (keyword) {
    assert.ok(title.replace("ของขวัญวาเลนไทน์", "วาเลนไทน์").startsWith(keyword) && description.includes(keyword), path);
    assert.ok(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "").includes(keyword), path);
  }
  assert.ok(html.split("</head>")[0].includes('name="google-site-verification" content="vbT2fdG4X9GeREaXb4viZPYrd5k2bLxdJB7Yvo-ff6U"'), path);
  // crawlers that do not run scripts must read a real price, not a loading message
  assert.doesNotMatch(html, /ตรวจราคา/, path);
  if (["/", "/about", "/gifts", "/gifts/no-address", "/terms"].includes(path) || (!english && body.includes('"WebApplication"'))) assert.ok(/ปกติ (<!-- -->)?39(<!-- -->)? บาท/.test(html) && /ปกติ (<!-- -->)?59(<!-- -->)? บาท/.test(html), path + " prices");
  if (english) assert.ok(/Regular price ฿(<!-- -->)?39/.test(html) && /Regular price ฿(<!-- -->)?59/.test(html), path + " prices");
  // a title that promises a number of messages must match what the page holds
  const promised = title.match(/(\d+) ข้อความ/)?.[1];
  if (promised) assert.ok(html.includes(promised + " ข้อความ แบ่งเป็น"), path + " title count");
  titles.add(title);
  descriptions.add(description);

  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), path + " twitter:card");
  assert.ok(html.includes('property="og:title"'), path);
  assert.ok(html.includes('rel="canonical" href="' + url + '"'), path + " canonical");
  // each language names itself and the other one; Thai is the default
  const thai = english ? origin + (path.slice(3) || "/") : url;
  assert.ok(html.includes('hrefLang="th-TH" href="' + thai + '"'), path);
  assert.ok(html.includes('hrefLang="x-default" href="' + thai + '"'), path);
  const other = html.match(/hrefLang="en" href="([^"]+)"/)?.[1];
  if (english) assert.equal(other, url);
  else if (other) assert.ok(routes.includes(other), path + " English version");
  pairs += other ? 1 : 0;
  assert.ok(html.includes('property="og:url" content="' + url + '"'), path);
  assert.ok(html.includes('property="og:image" content="' + origin + '/line/'), path + " og:image");
  assert.equal(html.match(/rel="canonical"/g)?.length, 1, path);
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(html.includes('name="twitter:image" content="' + image + '"'), path);
  shareImages.add(image);

  links.set(url, [...html.matchAll(/<a\s[^>]*>/g)].filter(m => !m[0].includes(" download=")) // a picture to save is not a page
    .map(m => m[0].match(/\shref="(\/[^"]*)"/)).filter(Boolean).map(m => new URL(m[1], origin).href.split("#")[0].replace(/\?start=valentine$/, "")));
  const scripts = [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, path);
  const graph = JSON.parse(scripts[0][1])["@graph"];
  assert.equal(new Set(graph.map(e => e["@id"])).size, graph.length);

  const org = graph.find(e => e["@type"] === "Organization");
  assert.ok(org?.sameAs?.includes("https://www.instagram.com/presentmellow/"), path + " Organization sameAs");

  const page = graph.find(e => e["@id"] === url + "#page");
  assert.equal(page.name, title);
  assert.equal(page.description, description);
  assert.equal(page.mainEntity?.length ?? 0, (html.match(/<summary\b/g) ?? []).length - (path === "/" ? 1 : 0));

  const printed = unescape(html);
  for (const question of page.mainEntity ?? []) {
    assert.ok(printed.includes(question.name) && printed.includes(question.acceptedAnswer.text), path + " FAQ mismatch");
    questions++;
  }

  const app = graph.find(e => e["@type"] === "WebApplication");
  if (app) {
    const regular = ["/snowglobe", "/grow"].includes(path.replace(/^\/en/, "")) ? [39, 59] : [0, 39, 59];
    const expected = free === null ? regular.filter(price => price === 0) : free ? regular.map(() => 0) : regular;
    assert.deepEqual(app.offers.map(o => o.price), expected, path);
    assert.ok(Array.isArray(app.featureList) && app.featureList.length >= 4, path + " featureList");
    if (!english) assert.ok((page.mainEntity?.length ?? 0) >= 4, path + " tool should have >=4 FAQs");
    if (!english) assert.match((await get(path + "?edit=test")).headers.get("x-robots-tag") ?? "", /noindex/);
    editors++;
  }

  const howto = graph.find(e => e["@type"] === "HowTo");
  if (howto) {
    assert.ok(howto.step?.length >= 3, path + " HowTo steps");
    howtos++;
  }

  const itemList = graph.find(e => e["@type"] === "ItemList");
  if (itemList) {
    assert.ok(itemList.itemListElement?.length >= 6, path + " ItemList");
    lists++;
  }
}

assert.equal(editors, 22); // 11 tools in two languages
assert.equal(pairs, 48); // 24 pages in two languages
assert.equal(howtos, 44); // home + 11 tools + 10 occasion guides, in two languages
assert.equal(lists, 5);   // /, /gifts, /wishes, /en, /en/gifts
assert.ok(shareImages.size >= 10, "Should use distinct per-product OG images");

const terms = origin + "/terms";
assert.ok(links.get(origin + "/").includes(terms));
assert.ok(links.get(origin + "/privacy").includes(terms));
assert.ok(links.get(terms).includes(origin + "/privacy"));
assert.equal((await get("/terms/", 308)).headers.get("location"), "/terms");
assert.equal((await get("/wishes/", 308)).headers.get("location"), "/wishes");

const reachable = new Set([origin + "/"]);
for (const url of reachable) {
  for (const target of links.get(url) ?? []) {
    if (target !== origin + "/my" && target !== reviews) {
      assert.ok(links.has(target), "Unknown internal link " + target + " on " + url);
      reachable.add(target);
    }
  }
}
assert.deepEqual(reachable, new Set(routes));

for (const image of shareImages) {
  const { headers } = await get(new URL(image).pathname);
  assert.match(headers.get("content-type") ?? "", /^image\//);
}
for (const path of ["/my", "/admin/login"]) assert.match((await get(path)).body, /name="robots" content="noindex/);
assert.equal((await get("/bouquet/", 308)).headers.get("location"), "/bouquet");
const reviewPage = (await get("/reviews")).body;
assert.equal(/name="robots" content="noindex/.test(reviewPage), !listed.includes(reviews), "/reviews is indexed only with reviews");
assert.ok(reviewPage.includes('rel="canonical" href="' + reviews + '"'));
assert.doesNotMatch(reviewPage, /"(?:Review|AggregateRating)"/, "no review markup: Google does not accept it for a site's reviews of itself");
await get("/gifts/not-a-guide", 404);
await get("/wishes/not-a-wish", 404);

console.log({ pages: routes.length, editors, howtos, lists, questions, ogImages: shareImages.size, sitemap: urls.length });
