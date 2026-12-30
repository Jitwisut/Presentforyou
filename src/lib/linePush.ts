import "server-only";
import { authDb } from "./authServer";
import { buildNotice, type Notice } from "./lineNotice";
import { site } from "./seo/site";

// Messages from our LINE Official Account (Messaging API). Off until LINE_CHANNEL_ACCESS_TOKEN is set.
// Its channel must be under the same LINE provider as the LINE Login channel, or the user ids do not match.
const API = process.env.LINE_API_URL ?? "https://api.line.me";
const token = () => process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
export const linePushOn = () => !!token() && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

const call = (path: string, init: RequestInit = {}) =>
  fetch(API + path, { ...init, cache: "no-store", signal: AbortSignal.timeout(8000), headers: { ...init.headers, Authorization: `Bearer ${token()}` } });

let friendUrl: string | null = null;
/** The page where people add our account as a friend. */
export async function addFriendUrl() {
  if (friendUrl) return friendUrl;
  const res = await call("/v2/bot/info");
  if (!res.ok) throw new Error(`LINE bot info ${res.status}`);
  const { basicId } = (await res.json()) as { basicId?: string };
  if (!basicId) throw new Error("LINE bot info has no basicId");
  return (friendUrl = `https://line.me/R/ti/p/${encodeURIComponent(basicId)}`);
}

/** False when they never added the account, or blocked it. */
export async function isFriend(lineSub: string) {
  const res = await call(`/v2/bot/profile/${encodeURIComponent(lineSub)}`);
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`LINE profile ${res.status}`);
  return true;
}

const LIFF = process.env.NEXT_PUBLIC_LIFF_ID;
/** Through LIFF, so the page opens inside LINE already signed in. */
const link = (path: string) => (LIFF ? `https://liff.line.me/${LIFF}${path}` : site + path);

type Waiting = Notice & { id: string; line_sub: string | null };

/** "sent", a reason to give up, or null to try again later. */
async function push(row: Waiting): Promise<"sent" | "quota" | "refused" | "no_line" | null> {
  if (!row.line_sub) return "no_line";
  try {
    const res = await call("/v2/bot/message/push", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Line-Retry-Key": row.id },
      body: JSON.stringify({ to: row.line_sub, messages: [buildNotice(row, link)] }),
    });
    if (res.ok || res.status === 409) return "sent"; // 409: LINE already took this retry key
    const body = await res.text().catch(() => "");
    console.error("LINE push failed", res.status, body.slice(0, 200));
    if (res.status === 429) return body.includes("monthly limit") ? "quota" : null;
    return res.status === 400 ? "refused" : null; // 401/403 is our setup and 5xx is LINE: neither is the message's fault
  } catch (e) {
    console.error("LINE push failed", e instanceof Error ? e.name : e);
    return null;
  }
}

/** Sends what is waiting. Safe to call at any time and from several places at once: each row is claimed first. */
export async function flushLine() {
  const db = authDb();
  const { data, error } = await db.rpc("claim_line_outbox", { p_limit: 50 });
  if (error) throw new Error(`claim_line_outbox: ${error.message}`);
  const rows = (data ?? []) as Waiting[];
  let sent = 0;
  for (let i = 0; i < rows.length; i += 10) {
    await Promise.all(rows.slice(i, i + 10).map(async (row) => {
      const result = await push(row);
      if (!result) return;
      const { error: saving } = await db.rpc("finish_line_outbox", { p_id: row.id, p_failed: result === "sent" ? null : result });
      if (saving) console.error("finish_line_outbox", saving.message);
      if (result === "sent") sent++;
    }));
  }
  return { claimed: rows.length, sent };
}
