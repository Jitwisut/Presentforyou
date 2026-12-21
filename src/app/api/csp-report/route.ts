// Receives Content-Security-Policy violation reports (see next.config.ts) and writes a short line to the server log.
// Both report formats are accepted: the older `report-uri` (application/csp-report) and the Reporting API
// `report-to` (application/reports+json). Private gift/join links and query strings are never logged.

export const dynamic = "force-dynamic";

const MAX_BYTES = 16_000;
const MAX_REPORTS = 20;

/** Page path without query, with the secret part of private links hidden. */
function page(value: unknown) {
  if (typeof value !== "string") return "?";
  try {
    return new URL(value).pathname.replace(/^\/(g|join)\/[^/]+/, "/$1/:id").slice(0, 120);
  } catch {
    return "?";
  }
}

/** Blocked resource as an origin or keyword ("inline", "eval", "data"), never a full URL. */
function blocked(value: unknown) {
  if (typeof value !== "string" || !value) return "?";
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" || url.protocol === "wss:" || url.protocol === "ws:"
      ? url.origin
      : url.protocol.replace(/:$/, "");
  } catch {
    return value.slice(0, 40);
  }
}

const field = (value: unknown, max = 60) => (typeof value === "string" ? value.slice(0, max) : "?");

interface Violation { page: string; directive: string; blocked: string; source: string }

function fromReport(r: Record<string, unknown>): Violation {
  // report-uri uses kebab-case keys, the Reporting API camelCase ones.
  return {
    page: page(r["document-uri"] ?? r.documentURL),
    directive: field(r["effective-directive"] ?? r.effectiveDirective ?? r["violated-directive"]),
    blocked: blocked(r["blocked-uri"] ?? r.blockedURL),
    source: blocked(r["source-file"] ?? r.sourceFile),
  };
}

export async function POST(req: Request) {
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) return new Response(null, { status: 413 });
  const text = await req.text().catch(() => "");
  if (!text || text.length > MAX_BYTES) return new Response(null, { status: 400 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const reports: Record<string, unknown>[] = [];
  if (Array.isArray(body)) {
    for (const item of body.slice(0, MAX_REPORTS))
      if (item?.type === "csp-violation" && item.body && typeof item.body === "object") reports.push(item.body);
  } else if (body && typeof body === "object" && "csp-report" in body) {
    const r = (body as Record<string, unknown>)["csp-report"];
    if (r && typeof r === "object") reports.push(r as Record<string, unknown>);
  }

  for (const r of reports) {
    const v = fromReport(r);
    console.warn(`[csp] ${v.directive} blocked=${v.blocked} page=${v.page} source=${v.source}`);
  }
  return new Response(null, { status: 204 });
}
