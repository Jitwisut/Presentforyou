import { authDb, bearer, reply } from "@/lib/authServer";

export const dynamic = "force-dynamic";

/** Special days: a day and a month of the signed-in person or guest, up to five. */
async function handle(req: Request, act: (db: ReturnType<typeof authDb>, user: string) => Promise<Response | null>) {
  const token = bearer(req);
  const db = authDb();
  const user = token ? (await db.auth.getUser(token)).data.user?.id : null;
  if (!user) return reply({ error: "unauthorized" }, 401);
  const stop = await act(db, user);
  if (stop) return stop;
  const { data, error } = await db.from("push_dates").select("id, month, day").eq("user_id", user).order("month").order("day");
  return error ? reply({ error: "not_read" }, 500) : reply({ dates: data });
}

export const GET = (req: Request) => handle(req, async () => null);

export const POST = (req: Request) => handle(req, async (db, user) => {
  const { month, day } = (await req.json().catch(() => null)) ?? {};
  const last = Number.isInteger(month) && month >= 1 && month <= 12 ? new Date(Date.UTC(2028, month, 0)).getUTCDate() : 0;
  if (!Number.isInteger(day) || day < 1 || day > last) return reply({ error: "bad_date" }, 400);
  const { data, error } = await db.rpc("push_add_date", { p_user: user, p_month: month, p_day: day });
  return error ? reply({ error: "not_saved" }, 500) : data ? null : reply({ error: "full" }, 409);
});

export const DELETE = (req: Request) => handle(req, async (db, user) => {
  const { id } = (await req.json().catch(() => null)) ?? {};
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return reply({ error: "bad_date" }, 400);
  const { error } = await db.from("push_dates").delete().eq("id", id).eq("user_id", user);
  return error ? reply({ error: "not_saved" }, 500) : null;
});
