// The parts of notifications that need no browser: encryption against the RFC's own example, addresses, and the words.
import assert from "node:assert/strict";
import { createDecipheriv, createECDH, createHmac, createPublicKey, verify } from "node:crypto";
import { registerHooks } from "node:module";
import "./ts-imports.mjs";
registerHooks({ resolve: (name, context, next) => name === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(name, context) });
const { allowedEndpoint, encrypt, newKeyPair, vapidHeader } = await import("../src/lib/webPush.ts");
const { pushWords } = await import("../src/lib/pushWords.ts");
const raw = (s) => Buffer.from(s, "base64url");

// RFC 8291, appendix A
const example = {
  p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
};
const body = encrypt("When I grow up, I want to be a watermelon", example, { salt: raw("DGv6ra1nlYgDCS1FRnbzlw"), privateKey: raw("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw") });
assert.equal(body.toString("base64url"), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");

// a device of our own reads what was written for it
const device = createECDH("prime256v1");
device.generateKeys();
const auth = Buffer.alloc(16, 7);
const words = JSON.stringify(pushWords.water("abc", 1));
const sent = encrypt(words, { p256dh: device.getPublicKey("base64url"), auth: auth.toString("base64url") });
const h = (k, ...p) => p.reduce((x, y) => x.update(y), createHmac("sha256", k)).digest(), one = Buffer.from([1]);
const theirs = sent.subarray(21, 86);
const secret = h(h(auth, device.computeSecret(theirs)), "WebPush: info\0", device.getPublicKey(), theirs, one);
const prk = h(sent.subarray(0, 16), secret);
const open = createDecipheriv("aes-128-gcm", h(prk, "Content-Encoding: aes128gcm\0", one).subarray(0, 16), h(prk, "Content-Encoding: nonce\0", one).subarray(0, 12));
open.setAuthTag(sent.subarray(-16));
const plain = Buffer.concat([open.update(sent.subarray(86, -16)), open.final()]);
assert.equal(plain.subarray(0, -1).toString(), words);

const keys = newKeyPair();
assert.deepEqual([keys.publicKey.length, keys.privateKey.length], [87, 43]);
const header = vapidHeader("https://web.push.apple.com/QK1", keys, "https://www.presentmellow.com/about", 1_800_000_000_000);
const [, token, k] = header.match(/^vapid t=([\w.-]+), k=([\w-]+)$/);
assert.equal(k, keys.publicKey);
const [head, claims, signature] = token.split(".");
assert.deepEqual(JSON.parse(raw(claims)), { aud: "https://web.push.apple.com", exp: 1_800_000_000 + 43_200, sub: "https://www.presentmellow.com/about" });
const point = raw(k);
const pub = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") } });
assert(verify("sha256", Buffer.from(`${head}.${claims}`), { key: pub, dsaEncoding: "ieee-p1363" }, raw(signature)));

// the server posts to push services and to nothing else
for (const ok of ["https://web.push.apple.com/QK1abc", "https://fcm.googleapis.com/fcm/send/x:y", "https://updates.push.services.mozilla.com/wpush/v2/g", "https://wns2-sg2p.notify.windows.com/w/?token=1"]) assert(allowedEndpoint(ok), ok);
for (const no of ["http://web.push.apple.com/x", "https://web.push.apple.com:8443/x", "https://push.apple.com.evil.example/x", "https://evilpush.apple.com.co/x", "https://notpush.apple.com/x", "https://127.0.0.1/x", "https://a@fcm.googleapis.com/x", "https://storage.googleapis.com/x", "nonsense", 5, undefined]) assert(!allowedEndpoint(no), String(no));

// what shows on a locked phone names nobody and gives nothing away
for (const m of [pushWords.opened(), pushWords.reply(), pushWords.water("secret-slug", 1), pushWords.water("secret-slug", 2), pushWords.date(7), pushWords.date(1)]) {
  assert(m.title && m.body && m.url.startsWith("/") && !m.url.startsWith("//"));
  assert.doesNotMatch(m.title + m.body, /secret-slug|วันเกิด|ครบรอบ|วาเลนไทน์|บอกรัก|แฟน/);
}
assert.equal(pushWords.water("abc", 2).url, "/my");
console.log("PASS encryption, signature, allowed addresses and quiet words");
