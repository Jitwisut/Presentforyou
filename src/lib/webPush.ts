import "server-only";
import { createCipheriv, createECDH, createHmac, createPrivateKey, randomBytes, sign } from "node:crypto";

/** Web Push without a library: the message is encrypted for one device (RFC 8291) and signed by the site (RFC 8292). */
export interface Device { endpoint: string; p256dh: string; auth: string }
export interface KeyPair { publicKey: string; privateKey: string }

const b64 = (b: Buffer) => b.toString("base64url");
const raw = (s: string) => Buffer.from(s, "base64url");
const hmac = (key: Buffer, ...parts: (Buffer | string)[]) => parts.reduce((h, p) => h.update(p), createHmac("sha256", key)).digest();
const ONE = Buffer.from([1]);

/** Push services of the browsers. The server posts to no other address, whatever a browser sends in. */
const HOSTS = /^(?:[\w-]+\.)*(?:push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$|^fcm\.googleapis\.com$/;
export function allowedEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && !url.username && !url.password && HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

export function newKeyPair(): KeyPair {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  // a private key that starts with zero bytes comes back short
  return { publicKey: b64(ecdh.getPublicKey()), privateKey: b64(Buffer.concat([Buffer.alloc(32), ecdh.getPrivateKey()]).subarray(-32)) };
}

/** `fixed` is only for checking against the example in the RFC. */
export function encrypt(text: string, device: Pick<Device, "p256dh" | "auth">, fixed?: { salt: Buffer; privateKey: Buffer }) {
  const ecdh = createECDH("prime256v1");
  if (fixed) ecdh.setPrivateKey(fixed.privateKey);
  else ecdh.generateKeys();
  const salt = fixed?.salt ?? randomBytes(16);
  const theirs = raw(device.p256dh), ours = ecdh.getPublicKey();
  const secret = hmac(hmac(raw(device.auth), ecdh.computeSecret(theirs)), "WebPush: info\0", theirs, ours, ONE);
  const prk = hmac(salt, secret);
  const key = hmac(prk, "Content-Encoding: aes128gcm\0", ONE).subarray(0, 16);
  const nonce = hmac(prk, "Content-Encoding: nonce\0", ONE).subarray(0, 12);
  const cipher = createCipheriv("aes-128-gcm", key, nonce);
  const size = Buffer.alloc(5);
  size.writeUInt32BE(4096);
  size[4] = ours.length;
  return Buffer.concat([salt, size, ours, cipher.update(text, "utf8"), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
}

export function vapidHeader(endpoint: string, keys: KeyPair, contact: string, now = Date.now()) {
  const point = raw(keys.publicKey);
  const key = createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", d: keys.privateKey, x: b64(point.subarray(1, 33)), y: b64(point.subarray(33)) } });
  const part = (o: object) => b64(Buffer.from(JSON.stringify(o)));
  const body = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`;
  return `vapid t=${body}.${b64(sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }))}, k=${keys.publicKey}`;
}

/** "gone" means the device will never answer again: the person removed the app or took the permission back. */
export async function sendPush(device: Device, message: object, keys: KeyPair, contact: string, ttl: number): Promise<"sent" | "gone" | "failed"> {
  if (!allowedEndpoint(device.endpoint)) return "gone";
  try {
    const res = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(ttl),
        Urgency: "normal",
        Authorization: vapidHeader(device.endpoint, keys, contact),
      },
      body: new Uint8Array(encrypt(JSON.stringify(message), device)),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return "sent";
    if (res.status === 404 || res.status === 410) return "gone";
    console.error("push refused", new URL(device.endpoint).hostname, res.status);
    return "failed";
  } catch {
    return "failed";
  }
}
