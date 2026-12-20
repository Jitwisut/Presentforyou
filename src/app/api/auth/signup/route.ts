import { authDb, captchaPassed, reply, signupAllowed } from "@/lib/authServer";
import { PASSWORD_MIN, checkUsername, normalizeUsername, usernameEmail } from "@/lib/usernames";

/** Creates a username + password account. The browser then signs in normally (and moves the guest's gifts). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? normalizeUsername(body.username) : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (checkUsername(username)) return reply({ error: "username" }, 400);
  if (password.length < PASSWORD_MIN || password.length > 72) return reply({ error: "password" }, 400);
  // Malformed requests above cost nothing; everything below is counted, then needs the captcha when one is configured.
  if (!(await signupAllowed(req))) return reply({ error: "rate" }, 429);
  if (!(await captchaPassed(body?.captcha))) return reply({ error: "captcha" }, 403);
  const { error } = await authDb().auth.admin.createUser({
    email: usernameEmail(username),
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error) return error.code === "email_exists" ? reply({ error: "taken" }, 409) : reply({ error: "failed" }, 500);
  return reply({ ok: true }, 201);
}
