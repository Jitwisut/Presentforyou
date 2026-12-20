import { reply } from "@/lib/authServer";
import { lineSessionHash, verifyLineIdToken } from "@/lib/lineAuth";

/**
 * Sign-in from inside LINE (LIFF): the page sends liff.getIDToken(), the server checks it with LINE
 * (which also proves it was issued to our channel) and answers with a one-time token_hash for verifyOtp.
 * The profile the browser could report itself is never trusted, only what LINE confirms.
 */
export async function POST(req: Request) {
  if (!process.env.LINE_CHANNEL_ID || !process.env.NEXT_PUBLIC_LIFF_ID) return reply({ error: "line_off" }, 503);
  let idToken: unknown;
  try {
    ({ idToken } = await req.json());
  } catch {
    return reply({ error: "bad_request" }, 400);
  }
  if (typeof idToken !== "string" || idToken.length < 20 || idToken.length > 4096) return reply({ error: "bad_request" }, 400);
  try {
    const profile = await verifyLineIdToken(idToken);
    const hash = profile && (await lineSessionHash(profile));
    if (!hash) return reply({ error: "line_failed" }, 401);
    return reply({ token_hash: hash });
  } catch {
    return reply({ error: "line_failed" }, 500);
  }
}
