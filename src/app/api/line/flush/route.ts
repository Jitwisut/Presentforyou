import { after } from "next/server";
import { flushLine, linePushOn } from "@/lib/linePush";

/**
 * A recipient's browser calls this after opening or answering a gift, so the sender hears about it right away.
 * It takes no input and only sends what the database already queued, so calling it by hand does nothing extra.
 */
export async function POST() {
  if (linePushOn()) after(() => flushLine().then(() => {}, (e) => console.error("flushLine", e)));
  return new Response(null, { status: 204 });
}
