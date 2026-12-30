import "server-only";
import { authDb } from "./authServer";
import type { PushMessage } from "./pushWords";
import { newKeyPair, sendPush, type Device, type KeyPair } from "./webPush";

/** Push services want an address of the site they can look at when something goes wrong. */
const CONTACT = "https://www.presentmellow.com/about";

let keys: KeyPair | null = null;

/** The site's key pair, made the first time it is asked for. Null until the notifications migration has run. */
export async function pushKeys(): Promise<KeyPair | null> {
  if (keys) return keys;
  try {
    const db = authDb();
    const read = () => db.from("push_keys").select("public_key, private_key").maybeSingle();
    let { data, error } = await read();
    if (error) return null;
    if (!data) {
      const made = newKeyPair();
      // two servers may start at once: the first one in wins and both read it back
      await db.from("push_keys").upsert({ id: true, public_key: made.publicKey, private_key: made.privateKey }, { onConflict: "id", ignoreDuplicates: true });
      ({ data, error } = await read());
    }
    if (error || !data) return null;
    return (keys = { publicKey: data.public_key, privateKey: data.private_key });
  } catch {
    return null;
  }
}

/** Sends to many devices a few at a time, and forgets the ones that are gone. */
export async function pushAll<T extends Device>(devices: T[], message: (device: T) => PushMessage, ttl: number) {
  const pair = devices.length ? await pushKeys() : null;
  const count = { sent: 0, gone: 0, failed: 0 };
  if (!pair) return count;
  const gone: string[] = [];
  const queue = [...devices];
  await Promise.all(Array.from({ length: 20 }, async () => {
    for (let device = queue.shift(); device; device = queue.shift()) {
      const result = await sendPush(device, message(device), pair, CONTACT, ttl);
      count[result]++;
      if (result === "gone") gone.push(device.endpoint);
    }
  }));
  for (let i = 0; i < gone.length; i += 50) await authDb().from("push_subscriptions").delete().in("endpoint", gone.slice(i, i + 50));
  return count;
}

export const cronAllowed = (req: Request) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
