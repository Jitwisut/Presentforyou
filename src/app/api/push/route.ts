import { authDb, bearer, reply } from "@/lib/authServer";
import { pushKeys } from "@/lib/pushServer";
import { allowedEndpoint } from "@/lib/webPush";

export const dynamic = "force-dynamic";

/** The public key a browser needs to say yes. Null keeps every notification button hidden. */
export async function GET() {
  return reply({ key: (await pushKeys())?.publicKey ?? null });
}

async function userOf(req: Request) {
  const token = bearer(req);
  if (!token) return null;
  const { data } = await authDb().auth.getUser(token);
  return data.user?.id ?? null;
}
const read = async (req: Request) => ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;

/** Save this device, or tell which account uses it now. `tree` follows one tree without an account. */
export async function POST(req: Request) {
  const { endpoint, p256dh, auth, tree } = await read(req);
  if (!allowedEndpoint(endpoint) || typeof p256dh !== "string" || !/^[\w-]{87}$/.test(p256dh) || typeof auth !== "string" || !/^[\w-]{22}$/.test(auth)) return reply({ error: "bad_device" }, 400);
  if (tree !== undefined && (typeof tree !== "string" || !/^[\w-]{4,80}$/.test(tree))) return reply({ error: "bad_tree" }, 400);
  const user = await userOf(req);
  const db = authDb();
  if (!user && !tree) {
    // nobody is signed in: only read back what this device already has
    const { data, error } = await db.from("push_subscriptions").select("opened, water, dates, push_trees(gifts(slug))").eq("endpoint", endpoint).maybeSingle();
    if (error || !data) return reply({ error: "unauthorized" }, 401);
    const { push_trees, ...kinds } = data;
    return reply({ ...kinds, trees: (push_trees as unknown as { gifts: { slug: string } }[]).map((t) => t.gifts.slug) });
  }
  const { data, error } = await db.rpc("push_save", { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_user: user, p_tree: tree ?? null });
  return error ? reply({ error: "not_saved" }, 500) : reply(data);
}

/** Turn one kind on or off. Knowing the endpoint is what proves it is this device. */
export async function PATCH(req: Request) {
  const body = await read(req);
  if (!allowedEndpoint(body.endpoint)) return reply({ error: "bad_device" }, 400);
  const change = Object.fromEntries(["opened", "water", "dates"].filter((k) => typeof body[k] === "boolean").map((k) => [k, body[k]]));
  if (!Object.keys(change).length) return reply({ error: "nothing" }, 400);
  const { data, error } = await authDb().from("push_subscriptions").update(change).eq("endpoint", body.endpoint).select("opened, water, dates").maybeSingle();
  return error || !data ? reply({ error: "not_saved" }, error ? 500 : 404) : reply(data);
}

/** Forget this device, or only one tree. */
export async function DELETE(req: Request) {
  const { endpoint, tree } = await read(req);
  if (!allowedEndpoint(endpoint)) return reply({ error: "bad_device" }, 400);
  const db = authDb();
  if (typeof tree === "string") {
    const [{ data: s }, { data: g }] = await Promise.all([
      db.from("push_subscriptions").select("id").eq("endpoint", endpoint).maybeSingle(),
      db.from("gifts").select("id").eq("slug", tree).maybeSingle(),
    ]);
    if (!s || !g) return reply({ ok: true });
    const { error } = await db.from("push_trees").delete().eq("subscription_id", s.id).eq("gift_id", g.id);
    return error ? reply({ error: "not_saved" }, 500) : reply({ ok: true });
  }
  const { error } = await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return error ? reply({ error: "not_saved" }, 500) : reply({ ok: true });
}
