// Local Supabase integration check. No transfer or Slip2Go request is made.
// node --env-file=.env.local scripts/ask-payment-db.mjs
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
const client = key => createClient(url, key, { auth: { persistSession: false } });
const admin = client(process.env.SUPABASE_SERVICE_ROLE_KEY);
const sender = client(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const recipient = client(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const get = async request => {
  const {data, error} = await request;
  if (error) throw Error(error.message);
  return data;
};
const owner = (await get(sender.auth.signInAnonymously())).user.id;
const transfer = randomBytes(32).toString("hex");
try {
  for (const [plan, price, days] of [["free",0,1/24],["sweet",39,7],["forever",79,15],["ultimate",129,30],["pkg_lover",39,15],["pkg_forever",59,365]]) {
    const gift = await get(sender.from("gifts").insert({
      type:"ask",owner_id:owner,payload:{ v:1, ask_plan:"ultimate" },
    }).select().single());
    const update = await sender.from("gifts").update({ ask_plan:"ultimate" }).eq("id",gift.id);
    assert.ok(update.error);
    if (price) {
      const params = {p_gift:gift.id,p_owner:owner,p_plan:plan,p_baht:price};
      const checkout = args => admin.rpc("ask_checkout",args);
      assert.ok((await sender.rpc("ask_checkout",params)).error);
      assert.ok(!(await get(checkout({...params,p_owner:randomUUID()})))?.id);
      assert.ok((await checkout({...params,p_baht:1})).error);
      const order = await get(checkout(params));
      assert.ok(order.id);
      assert.equal((await get(checkout(params))).id,order.id);
      const args = {p_owner:owner,p_order:order.id};
      const redeem = (hash,dt=new Date()) => admin.rpc("ask_redeem", {...args,p_hash:hash,p_transferred:dt.toISOString()});
      assert.equal(await get(redeem(transfer)),false);
      await get(admin.from("ask_orders").update({last_attempt:null}).eq("owner_id",owner));
      assert.equal((await get(admin.rpc("ask_begin_check",args))).id,order.id);
      assert.ok(!(await get(admin.rpc("ask_begin_check",args)))?.id);
      assert.equal(await get(redeem(transfer,new Date(Date.now()-3600000))),false);
      if (plan !== "sweet") assert.equal(await get(redeem(transfer)),false);
      const hash = plan === "sweet" ? transfer : randomBytes(32).toString("hex");
      const results = await Promise.all([get(redeem(hash)),get(redeem(hash))]);
      assert.equal(results.filter(Boolean).length,1);
    }
    const send = time => get(sender.rpc("send_gift",{p_id:gift.id,p_unlock_at:time}));
    const scheduled = plan === "forever" ? new Date(Date.now()+2*86400000).toISOString() : null;
    const sent = await send(scheduled);
    if (scheduled) assert.equal(Date.parse(sent.unlock_at), Date.parse(scheduled));
    const expected = plan === "pkg_lover" ? "free" : plan === "pkg_forever" ? "ultimate" : plan;
    assert.equal(sent.ask_plan,expected);
    if (plan.startsWith("pkg_")) assert.equal(sent.package,plan.slice(4));
    assert.equal(Date.parse(sent.expires_at)-Date.parse(sent.unlock_at),days*86400000);
    assert.equal((await send(new Date(Date.now()+86400000).toISOString())).expires_at,sent.expires_at);
    const opened = await get(recipient.rpc("open_gift",{p_slug:gift.slug}));
    if (scheduled) {
      assert.equal(opened.locked,true);
      assert.equal(opened.payload,undefined);
    } else {
      assert.equal(opened.ask_plan,expected);
    }
    assert.equal(opened.transfer_hash,undefined);
    console.log("PASS",plan,days,"days");
  }
} finally {
  await get(admin.from("ask_orders").delete().eq("owner_id",owner));
  await get(admin.auth.admin.deleteUser(owner));
}
