import "server-only";
import { authDb } from "./authServer";
import type { GiftPeek } from "./supabase-server";

const SLUG = /^[\w-]{4,80}$/;

/** The gift owner's own storage folder and the names in it that start with `prefix` (newest first). */
async function ownerFiles(slug: string, prefix: string) {
  if (!SLUG.test(slug) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const db = authDb();
  const { data: gift } = await db.from("gifts").select("owner_id").eq("slug", slug).maybeSingle();
  const owner = gift?.owner_id as string | undefined;
  if (!owner) return null;
  const { data: files } = await db.storage
    .from("gift-media")
    .list(owner, { search: prefix, limit: 100, sortBy: { column: "name", order: "desc" } });
  const names = (files ?? []).map((f) => f.name).filter((n) => n.startsWith(prefix));
  // the browser-facing project URL, never the internal one the server may use to reach Supabase
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "")}/storage/v1/object/public/gift-media/${owner}/`;
  return { names, url: (name: string) => base + name };
}

/**
 * Public URL of the newest real picture the sender captured for this gift (see lib/lineCover), or null.
 * Only files inside the gift owner's own storage folder count, so nobody can point a card at someone else's image.
 * A scheduled gift stays a surprise, so there is no picture before it opens. A countdown room has nothing to give away.
 */
export async function giftCoverUrl(slug: string, peek: Pick<GiftPeek, "type" | "locked">): Promise<string | null> {
  if (peek.locked && peek.type !== "countdown") return null;
  try {
    const prefix = `cover-${slug}-`;
    const found = await ownerFiles(slug, prefix);
    if (!found) return null;
    const newest = found.names.filter((n) => /^\d{10,16}\.jpg$/.test(n.slice(prefix.length))).sort().pop();
    return newest ? found.url(newest) : null;
  } catch {
    return null;
  }
}

export interface BoothShots {
  strip: string;
  preview: string;
  photos: { url: string; w: number; h: number }[];
}

/** The newest complete photobooth set uploaded for LINE (see lib/lineStrip), or null. */
export async function giftBoothShots(slug: string): Promise<BoothShots | null> {
  try {
    const prefix = `booth-${slug}-`;
    const found = await ownerFiles(slug, prefix);
    if (!found) return null;
    const parsed = found.names
      .map((n) => n.slice(prefix.length).match(/^(\d{10,16})-(strip|prev|p(\d{1,2})-(\d{1,4})x(\d{1,4}))\.jpg$/))
      .filter((m): m is RegExpMatchArray => !!m);
    // newest upload whose strip (written last) is there
    const stamp = parsed.filter((m) => m[2] === "strip").map((m) => m[1]).sort().pop();
    if (!stamp) return null;
    const set = parsed.filter((m) => m[1] === stamp);
    const file = (rest: string) => found.url(`${prefix}${stamp}-${rest}.jpg`);
    const photos = set
      .filter((m) => m[3] !== undefined && +m[4] > 0 && +m[5] > 0)
      .sort((a, b) => +a[3] - +b[3])
      .map((m) => ({ url: file(`p${m[3]}-${m[4]}x${m[5]}`), w: +m[4], h: +m[5] }));
    return { strip: file("strip"), preview: set.some((m) => m[2] === "prev") ? file("prev") : file("strip"), photos };
  } catch {
    return null;
  }
}
