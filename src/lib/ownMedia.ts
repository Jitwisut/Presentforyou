// A gift's payload, and what friends add to it, can be written by anyone with the right link. Photos and voice notes are
// therefore only loaded from our own storage: any other address could watch who opens a gift, or swap the picture later.

/** The address of a file in our public gift-media bucket. */
export function isGiftMediaUrl(u: unknown): u is string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  return typeof u === "string" && !!base && u.startsWith(base + "/storage/v1/object/public/gift-media/") && u.length < 400 && !/[\s"'<>\\]/.test(u);
}

export const ownMedia = (u: unknown) => (isGiftMediaUrl(u) ? u : null);

/** Up to `max` photos of our own. */
export const ownPhotos = (list: unknown, max: number): string[] => (Array.isArray(list) ? list.filter(isGiftMediaUrl).slice(0, max) : []);
