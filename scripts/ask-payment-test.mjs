// node --experimental-strip-types --test scripts/ask-payment-test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { checkSlip, validateSlip } from "../src/lib/slip2go.ts";
import { ASK_PLANS } from "../src/lib/askPlans.ts";

const now = Date.parse("2026-12-12T07:12:35Z");
const created = new Date(now - 90000).toISOString();
const data = { transRef: "sample-transfer", dateTime: new Date(now).toISOString(), amount: 39 };
const validate = (patch, code = "200200") => validateSlip({ code, data: { ...data, ...patch } }, 39, created, now);

test("only condition-verified payments with a fresh, exact transfer are accepted", () => {
  assert.match(validate({}).hash, /^[a-f0-9]{64}$/);
  for (const code of ["200000", "200202", "200401", "200402", "200403", "200404", "200500", "200501", "200502", ""]) {
    assert.ok(validate({}, code).error, code);
  }
  for (const patch of [{ amount: 38.99 }, { amount: 79 }, { dateTime: "invalid" }, { transRef: "" },
    { dateTime: new Date(now - 300000).toISOString() }, { dateTime: new Date(now + 300000).toISOString() }]) {
    assert.ok(validate(patch).error);
  }
});

test("image requests ask Slip2Go to check the destination, exact amount and duplicates", async t => {
  const receiver = { accountType: "02001", accountNumber: "0000000000", accountNameTH: "ทดสอบ" };
  const url = "https://example.invalid";
  t.mock.method(globalThis, "fetch", async (endpoint, opts) => {
    assert.equal(endpoint, url + "/api/verify-slip/qr-image/info");
    assert.equal(opts.headers.Authorization, "Bearer test");
    assert.equal(opts.body.get("file").type, "image/png");
    assert.deepEqual(JSON.parse(opts.body.get("payload")), {
      checkDuplicate: true, checkReceiver: [receiver], checkAmount: { type: "eq", amount: "39.00" },
    });
    return Response.json({ code: "200200", data: { ...data, dateTime: new Date().toISOString() } });
  });
  const result = await checkSlip(new File(["image"], "sample.png", {type:"image/png"}),
    ASK_PLANS.sweet.price, new Date().toISOString(), { origin: url, key: "test", receiver });
  assert.ok(result.hash);
});
