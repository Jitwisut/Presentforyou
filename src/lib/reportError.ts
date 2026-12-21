"use client";

// Sends browser crashes to /api/client-error. At most a few per page so a render loop cannot spam it.
let sent = 0;
const MAX_PER_PAGE = 5;
const seen = new Set<string>();

/** Noise that is not ours: extensions, cross-origin scripts without details, benign browser warnings. */
function ignored(message: string, stack: string) {
  return (
    /^Script error\.?$/.test(message) ||
    /ResizeObserver loop/.test(message) ||
    /(chrome|moz|safari(-web)?)-extension:\/\//.test(stack) ||
    /AbortError|The user aborted a request|signal is aborted/i.test(message)
  );
}

export function reportError(error: unknown, extra: { digest?: string } = {}) {
  if (typeof window === "undefined" || sent >= MAX_PER_PAGE) return;
  const err = error instanceof Error ? error : null;
  const message = (err?.message ?? (typeof error === "string" ? error : String(error))).slice(0, 500);
  const stack = (err?.stack ?? "").slice(0, 2000);
  if (!message || ignored(message, stack)) return;
  const key = message + stack.slice(0, 200);
  if (seen.has(key)) return;
  seen.add(key);
  sent++;
  const body = JSON.stringify({ message, stack, path: location.pathname, digest: extra.digest });
  try {
    if (!navigator.sendBeacon?.("/api/client-error", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/client-error", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
    }
  } catch {
    // reporting must never throw
  }
}
