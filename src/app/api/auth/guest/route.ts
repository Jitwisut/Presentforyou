import { authDb, bearer, makeTicket, reply, ticketCookie } from "@/lib/authServer";

/** Called right before a guest signs in: remembers (in a signed, httpOnly cookie) which guest account to merge afterwards. */
export async function POST(req: Request) {
  const token = bearer(req);
  if (!token) return reply({ guest: false });
  const { data } = await authDb().auth.getUser(token);
  if (!data.user?.is_anonymous) return reply({ guest: false });
  const res = reply({ guest: true });
  res.headers.append("Set-Cookie", ticketCookie(makeTicket(data.user.id)));
  return res;
}
