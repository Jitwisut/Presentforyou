/** Thai pages that also exist in English under /en. Safe to import in client components. */
const ENGLISH = new Set([
  "/", "/about", "/gifts",
  "/bouquet", "/cake", "/card", "/photobooth", "/crochet", "/ask", "/countdown", "/grow", "/jar", "/snowglobe", "/christmas",
  "/gifts/birthday", "/gifts/new-year", "/gifts/anniversary", "/gifts/apology", "/gifts/confession",
  "/gifts/long-distance", "/gifts/group-card", "/gifts/valentine", "/gifts/graduation", "/gifts/christmas",
]);

/** The English address of a Thai page, or undefined while the page is only in Thai. */
export const enPath = (path: string) => (ENGLISH.has(path) ? (path === "/" ? "/en" : "/en" + path) : undefined);

export const isEnglish = (path: string) => path === "/en" || path.startsWith("/en/");
