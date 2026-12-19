import { TICKET_COOKIE, authDb, bearer, cookieOf, readTicket, reply, ticketCookie } from "@/lib/authServer";

/** After sign-in: move the guest's gifts to the signed-in account. Needs both the ticket cookie and the new session. */
export async function POST(req: Request) {
  const guestId = readTicket(cookieOf(req, TICKET_COOKIE));
  const token = bearer(req);
  if (!guestId || !token) return reply({ moved: 0 });
  const db = authDb();
  const { data } = await db.auth.getUser(token);
  const user = data.user;
  if (!user || user.is_anonymous) return reply({ error: "unauthorized" }, 401);
  let moved = 0;
  if (user.id !== guestId) {
    const { data: n, error } = await db.rpc("merge_guest_account", { p_from: guestId, p_to: user.id });
    if (error) return reply({ error: "merge_failed" }, 500);
    moved = Number(n) || 0;
  }
  const res = reply({ moved });
  res.headers.append("Set-Cookie", ticketCookie("", 0));
  return res;
}
