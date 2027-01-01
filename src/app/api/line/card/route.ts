import { reply, siteOrigin } from "@/lib/authServer";
import { REPLY_KINDS, buildGiftCard, buildPhotoCarousel, buildReplyCard, buildStripMessages, heroPath, type ReplyKind } from "@/lib/lineFlex";
import { peekGift, serverSupabase } from "@/lib/supabase-server";
import { giftBoothShots, giftCoverUrl } from "@/lib/lineCoverServer";

const TOKEN = /^[\w-]{4,80}$/;

/**
 * The LINE card for a gift (?g=<slug>) or a group invite (?j=<token>). Reads only the public, side-effect-free
 * peek_gift / get_group RPCs, so building a card never marks a gift as opened.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("g");
  const token = url.searchParams.get("j");
  const origin = siteOrigin(req);
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
  const open = (path: string) => (liffId ? `https://liff.line.me/${liffId}${path}` : `${origin}${path}`);

  if (slug && TOKEN.test(slug)) {
    const peek = await peekGift(slug);
    if (peek === "unavailable") return reply({ error: "unavailable" }, 503);
    if (!peek) return reply({ error: "not_found" }, 404);
    if (peek.expired) return reply({ error: "expired" }, 410);
    // the sender's own 3D gift when they captured one, otherwise the stock picture for its type
    const cover = await giftCoverUrl(slug, peek);
    const card = buildGiftCard({
      kind: "gift",
      type: peek.type,
      sender: peek.sender_name,
      recipient: peek.recipient_name,
      openUrl: open(`/g/${slug}`),
      heroUrl: cover ?? origin + heroPath(peek.type),
      fxBase: origin,
      unlockAt: peek.locked ? peek.unlock_at : null,
    });
    const hero = cover ?? heroPath(peek.type);

    // photobooth extras: ?as=strip (the strip as a picture + the card) or ?as=photos (a swipeable card per photo)
    const as = url.searchParams.get("as");
    if (as === "strip" || as === "photos") {
      if (peek.type !== "photobooth") return reply({ error: "bad_request" }, 400);
      // a scheduled gift stays a surprise: no photos in the chat before it unlocks
      if (peek.locked) return reply({ error: "locked" }, 409);
      const shots = await giftBoothShots(slug);
      if (!shots) return reply({ error: "no_strip" }, 404);
      if (as === "strip") return reply({ ...card, hero: shots.preview, messages: buildStripMessages(card.message, shots.strip, shots.preview) });
      if (!shots.photos.length) return reply({ error: "no_strip" }, 404);
      const carousel = buildPhotoCarousel(card.message, shots.photos, open(`/g/${slug}`), peek.sender_name);
      return reply({ ...card, hero: shots.photos[0].url, messages: [carousel] });
    }
    return reply({ ...card, hero });
  }

  if (token && TOKEN.test(token)) {
    const { data, error } = await serverSupabase().rpc("get_group", { p_token: token });
    if (error) return reply({ error: "unavailable" }, 503);
    const group = data as { type?: string; sender_name?: string | null; recipient_name?: string | null; closed?: boolean; countdown?: { unlock_at: string } | null } | null;
    if (!group?.type) return reply({ error: "not_found" }, 404);
    if (group.closed) return reply({ error: "expired" }, 410);
    const card = buildGiftCard({
      kind: "join",
      type: group.type,
      sender: group.sender_name,
      recipient: group.recipient_name,
      openUrl: open(`/join/${token}`),
      heroUrl: origin + heroPath(group.type),
      fxBase: origin,
      unlockAt: group.countdown?.unlock_at,
    });
    return reply({ ...card, hero: heroPath(group.type) });
  }

  return reply({ error: "bad_request" }, 400);
}

/**
 * The card a recipient sends back to the sender ("opened it", "said YES", "blew the candles"…).
 * Body: { g: slug, kind, message?, details? }. The words come from the recipient, who is the one sending the card
 * from their own LINE account; the gift itself is only read through peek_gift (never marked as opened here).
 */
export async function POST(req: Request) {
  let body: { g?: unknown; kind?: unknown; message?: unknown; details?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply({ error: "bad_request" }, 400);
  }
  const slug = typeof body.g === "string" ? body.g : "";
  const kind = (REPLY_KINDS as string[]).includes(body.kind as string) ? (body.kind as ReplyKind) : "opened";
  if (!TOKEN.test(slug)) return reply({ error: "bad_request" }, 400);
  const message = typeof body.message === "string" ? body.message.slice(0, 200) : "";
  const details = Array.isArray(body.details) ? body.details.filter((d): d is string => typeof d === "string").slice(0, 3) : [];

  const peek = await peekGift(slug);
  if (peek === "unavailable") return reply({ error: "unavailable" }, 503);
  if (!peek) return reply({ error: "not_found" }, 404);
  if (peek.expired) return reply({ error: "expired" }, 410);

  const origin = siteOrigin(req);
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
  const cover = await giftCoverUrl(slug, peek);
  const card = buildReplyCard({
    kind,
    type: peek.type,
    from: peek.recipient_name,
    to: peek.sender_name,
    message,
    details,
    openUrl: liffId ? `https://liff.line.me/${liffId}/g/${slug}` : `${origin}/g/${slug}`,
    heroUrl: cover ?? origin + heroPath(peek.type),
      fxBase: origin,
  });
  return reply({ ...card, hero: cover ?? heroPath(peek.type) });
}
