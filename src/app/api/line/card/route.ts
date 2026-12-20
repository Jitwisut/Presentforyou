import { reply, siteOrigin } from "@/lib/authServer";
import { buildGiftCard, heroPath } from "@/lib/lineFlex";
import { peekGift, serverSupabase } from "@/lib/supabase-server";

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
    const card = buildGiftCard({
      kind: "gift",
      type: peek.type,
      sender: peek.sender_name,
      recipient: peek.recipient_name,
      openUrl: open(`/g/${slug}`),
      heroUrl: origin + heroPath(peek.type),
      unlockAt: peek.locked ? peek.unlock_at : null,
    });
    return reply({ ...card, hero: heroPath(peek.type) });
  }

  if (token && TOKEN.test(token)) {
    const { data, error } = await serverSupabase().rpc("get_group", { p_token: token });
    if (error) return reply({ error: "unavailable" }, 503);
    const group = data as { type?: string; sender_name?: string | null; recipient_name?: string | null; closed?: boolean } | null;
    if (!group?.type) return reply({ error: "not_found" }, 404);
    if (group.closed) return reply({ error: "expired" }, 410);
    const card = buildGiftCard({
      kind: "join",
      type: group.type,
      sender: group.sender_name,
      recipient: group.recipient_name,
      openUrl: open(`/join/${token}`),
      heroUrl: origin + heroPath(group.type),
    });
    return reply({ ...card, hero: heroPath(group.type) });
  }

  return reply({ error: "bad_request" }, 400);
}
