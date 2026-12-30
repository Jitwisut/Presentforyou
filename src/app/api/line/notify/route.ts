import type { User } from "@supabase/supabase-js";
import { authDb, bearer, reply } from "@/lib/authServer";
import { addFriendUrl, isFriend, linePushOn } from "@/lib/linePush";

async function signedIn(req: Request): Promise<User | null> {
  const token = bearer(req);
  if (!token) return null;
  const { data } = await authDb().auth.getUser(token);
  return data.user && !data.user.is_anonymous ? data.user : null;
}
const lineSub = (user: User) => (typeof user.app_metadata.line_sub === "string" ? user.app_metadata.line_sub : null);

/** The person's LINE switches, and whether our messages can reach them at all. */
export async function GET(req: Request) {
  if (!linePushOn()) return reply({ on: false });
  try {
    const user = await signedIn(req);
    if (!user) return reply({ error: "unauthorized" }, 401);
    const sub = lineSub(user);
    if (!sub) return reply({ on: true, line: false });
    const [saved, friend, addUrl] = await Promise.all([
      authDb().from("line_settings").select("gifts,dates").eq("user_id", user.id).maybeSingle(), isFriend(sub), addFriendUrl(),
    ]);
    if (saved.error) throw new Error(saved.error.message);
    return reply({ on: true, line: true, friend, addUrl, gifts: !!saved.data?.gifts, dates: !!saved.data?.dates });
  } catch (e) {
    console.error("line notify", e);
    return reply({ error: "unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!linePushOn()) return reply({ error: "line_off" }, 503);
  let body: Record<string, unknown>;
  try {
    body = Object(await req.json());
  } catch {
    return reply({ error: "bad_request" }, 400);
  }
  const change: { gifts?: boolean; dates?: boolean } = {};
  for (const key of ["gifts", "dates"] as const) if (typeof body[key] === "boolean") change[key] = body[key];
  if (!Object.keys(change).length) return reply({ error: "bad_request" }, 400);
  try {
    const user = await signedIn(req);
    if (!user) return reply({ error: "unauthorized" }, 401);
    const sub = lineSub(user);
    if (!sub) return reply({ error: "not_line" }, 409);
    // turning off always works, even while LINE is down
    if ((change.gifts || change.dates) && !(await isFriend(sub))) return reply({ error: "need_friend" }, 409);
    const { error } = await authDb().from("line_settings").upsert({ user_id: user.id, ...change, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return reply(change);
  } catch (e) {
    console.error("line notify", e);
    return reply({ error: "unavailable" }, 503);
  }
}
