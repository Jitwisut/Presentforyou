/**
 * Google Analytics 4, only after the visitor allows it (components/Analytics loads the tag).
 * Gifts are personal: no gift link, id, name, title or message may go through here.
 * GA_ID is empty until NEXT_PUBLIC_GA_ID is set in Vercel, and then nothing below does anything.
 */
const id = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
export const GA_ID = /^G-[A-Z0-9]+$/.test(id) ? id : "";

/** Pages with a secret in the address, a person's name in the title, or an account. A new page like that goes here too (scripts/analytics-test.mjs checks). */
const PRIVATE = /^\/(g|join|kitchen|windows|my|dates|account|login|auth|line|admin)(\/|$)/;
export const isPrivate = (path: string) => PRIVATE.test(path);

/** The pages where a gift is made, named after its type. */
export const BUILDERS = /^\/(bouquet|cake|card|photobooth|crochet|ask|countdown|grow|jar|snowglobe|christmas)$/;

/** Everything else in a query is dropped, such as ?edit=<gift id>. */
const KEEP = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "from", "start"];

/** The address as Analytics may see it. */
export function cleanUrl(href: string) {
  const url = new URL(href);
  if (isPrivate(url.pathname)) return url.origin + "/private";
  const query = new URLSearchParams();
  for (const key of KEEP) {
    const value = url.searchParams.get(key);
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return url.origin + url.pathname + (text ? "?" + text : "");
}

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: Gtag }
}

/** Does nothing until the visitor has allowed Analytics, and nothing on private pages. */
export function track(name: string, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined" || isPrivate(location.pathname)) return;
  window.gtag?.("event", name, params);
}

const counted = new Set<string>();
/** Each gift counts once even if it is published twice. Its id stays here. */
export function trackGiftCreated(gift: { id: string; type: string; package?: string }) {
  if (counted.has(gift.id)) return;
  counted.add(gift.id);
  track("gift_created", { gift_type: gift.type, plan: gift.package ?? "starter" });
}
