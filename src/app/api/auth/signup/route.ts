import { authDb, reply } from "@/lib/authServer";
import { PASSWORD_MIN, checkUsername, normalizeUsername, usernameEmail } from "@/lib/usernames";

// Best-effort brake per server instance (serverless instances do not share memory); add a captcha before opening wide.
const hits = new Map<string, number[]>();
const LIMIT = 8; // sign-ups (and rejected attempts) per hour per address
const WINDOW_MS = 60 * 60 * 1000;
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return recent.length > LIMIT;
}

/** Creates a username + password account. The browser then signs in normally (and moves the guest's gifts). */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (throttled(ip)) return reply({ error: "rate" }, 429);
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? normalizeUsername(body.username) : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (checkUsername(username)) return reply({ error: "username" }, 400);
  if (password.length < PASSWORD_MIN || password.length > 72) return reply({ error: "password" }, 400);
  const { error } = await authDb().auth.admin.createUser({
    email: usernameEmail(username),
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error) return error.code === "email_exists" ? reply({ error: "taken" }, 409) : reply({ error: "failed" }, 500);
  return reply({ ok: true }, 201);
}
