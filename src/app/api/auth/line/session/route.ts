import { lineSessionCookie, readLineSession, reply } from "@/lib/authServer";

/** Step 3 of "Log in with LINE": /auth/callback picks up the one-time token that step 2 left in this browser's cookie. Works once. */
export async function POST(req: Request) {
  let hash = "";
  try {
    hash = readLineSession(req);
  } catch {
    // a cookie we did not write
  }
  const res = hash ? reply({ token_hash: hash }) : reply({ error: "no_session" }, 401);
  res.headers.append("Set-Cookie", lineSessionCookie(""));
  return res;
}
