// Local production server on 3218. Exercise keyboard interaction and accessibility tree.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 844, 1440]) {
      const p = await browser.newPage({ viewport: { width, height: width === 844 ? 390 : 800 }, reducedMotion: "reduce" });
      p.setDefaultTimeout(15000);
      p.setDefaultNavigationTimeout(60000);
      const origin = "http://127.0.0.1:3218";
      await p.route("**/*", route => route.request().url().startsWith(origin + "/") && route.request().method()==="GET" ? route.continue() : route.abort());
      // Wait for the hydrated pricing subscriber, not unrelated Next route prefetches.
      await p.route("**/api/site", route => route.fulfill({ json: {free:false, payments:false} }));
      const visit = async path => {
        await Promise.all([
          p.waitForResponse(origin + "/api/site"),
          p.goto(origin + path, { waitUntil: "load" }),
        ]);
        await p.evaluate(() => document.fonts.ready);
      };
      await visit("/");
      const menu = p.locator("header button[aria-expanded]:visible").first();
      await menu.focus();
      await menu.press("Enter");
      await p.waitForFunction(() => !!document.querySelector('header button[aria-expanded="true"]'));
      await p.keyboard.press("Escape");
      await p.waitForFunction(() => !document.querySelector('header button[aria-expanded="true"]'));
      assert(await menu.evaluate(e => e === document.activeElement));
      await visit("/jar");
      await p.getByRole("button", { name: "ตั้งเวลาเปิด" }).press("Enter");
      const field = p.getByLabel("วันและเวลาเปิดของขวัญ");
      await field.focus();
      assert.match(await field.ariaSnapshot(), /วันและเวลาเปิดของขวัญ/);
      assert.equal(await field.evaluate(e => getComputedStyle(e).outlineWidth), "3px");
      await field.fill("2030-01-02T03:04");
      await p.getByRole("button", { name: "+ เพิ่มจดหมาย" }).press("Enter");
      await p.getByPlaceholder("เช่น คิดถึง", {exact:true}).fill("น้ำผึ้งที่หนึ่ง");
      await p.locator('textarea[rows="4"]').fill("W".repeat(400));
      await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const result = await p.evaluate(async () => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        violations: (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"] } })).violations.map(v=>[v.id,v.nodes[0].html.slice(0,120)]),
      }));
      assert.deepEqual(result, {overflow:0, violations:[]});
      console.log(engine.name(), width, "PASS keyboard, focus, accessible name, expanded form");
      await p.close();
    }
  } finally { await browser.close(); }
}
