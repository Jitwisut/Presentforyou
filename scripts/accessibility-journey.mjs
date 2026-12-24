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
      await p.locator(".skip-link").press("Enter");
      assert.equal(await p.locator("main#main-content:focus").count(), 1);
      await p.locator("#products").scrollIntoViewIfNeeded();
      const visibleCards = await p.locator("#products .grid > *").evaluateAll(cards =>
        cards.filter(card => card.getClientRects().length && Number(getComputedStyle(card).opacity) > 0).length);
      assert.equal(visibleCards, 11);
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const menu = p.locator("header button[aria-expanded]:visible").first();
      await menu.focus();
      await menu.press("Enter");
      await p.waitForFunction(() => !!document.querySelector('header button[aria-expanded="true"]'));
      await p.keyboard.press("Escape");
      await p.waitForFunction(() => !document.querySelector('header button[aria-expanded="true"]'));
      assert(await menu.evaluate(e => e === document.activeElement));
      await visit("/countdown");
      const preview = p.getByRole("button", { name: "ดูตัวอย่างพลุ" });
      await preview.press("Enter");
      const dialog = p.getByRole("dialog", { name: "ตัวอย่างพลุ" });
      await dialog.waitFor();
      for (const key of ["Tab", "Tab", "Shift+Tab"]) {
        await p.keyboard.press(key);
        assert.equal(await dialog.locator("button:focus").count(), 1, key);
      }
      await p.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert(await preview.evaluate(e => document.activeElement === e));

      if (width === 844) {
        await p.setViewportSize({ width: 667, height: 375 });
        await visit("/grow");
        const slider = p.getByRole("slider", { name: "ลองดูการเติบโต" });
        await slider.waitFor();
        assert((await slider.boundingBox()).width >= 120);
        await p.setViewportSize({ width, height: 390 });
      }

      await visit("/about");
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await visit("/line/share?g=x");
      await p.getByText("ลิงก์นี้ไม่ถูกต้อง").waitFor();
      assert.equal(new URL(p.url()).pathname, "/line/share");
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
