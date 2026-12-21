import type { Instrumentation } from "next";

/** Server errors (pages, route handlers, server actions) go to the app_errors table shown in the admin panel. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("./lib/errorLog");
  const error = err instanceof Error ? err : null;
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : null;
  const ua = request.headers["user-agent"];
  await logError({
    source: "server",
    message: `${context.routeType} ${context.routePath}: ${error?.message ?? String(err)}`,
    path: request.path,
    digest,
    stack: error?.stack ?? null,
    userAgent: Array.isArray(ua) ? ua[0] : ua ?? null,
  });
};
