import { clientIp } from "@/lib/authServer";
import { logError } from "@/lib/errorLog";

// Browser crashes (see lib/reportError.ts). The database also caps the whole site at 300 rows per 10 minutes.

export const dynamic = "force-dynamic";

const MAX_BYTES = 8_000;
const PER_IP = 20; // per 10 minutes per server instance
const WINDOW_MS = 10 * 60_000;
const recent = new Map<string, number[]>();

function allowed(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) for (const [k, v] of recent) if (!v.some((t) => now - t < WINDOW_MS)) recent.delete(k);
  return hits.length <= PER_IP;
}

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.slice(0, max) : null);

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return new Response(null, { status: 413 });
  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > MAX_BYTES) return new Response(null, { status: 400 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const message = text(body?.message, 500);
  if (!message) return new Response(null, { status: 400 });
  if (!allowed(clientIp(req))) return new Response(null, { status: 429 });
  await logError({
    source: "browser",
    message,
    path: text(body.path, 400),
    digest: text(body.digest, 64),
    stack: text(body.stack, 2000),
    userAgent: req.headers.get("user-agent"),
  });
  return new Response(null, { status: 204 });
}
