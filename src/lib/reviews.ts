import "server-only";
import { cache } from "react";
import type { GiftType } from "./gifts";
import { serverSupabase } from "./supabase-server";

export interface PublicReview { id: string; type: GiftType; rating: number; body: string; name: string; date: string }
export interface PublicReviews { total: number; average: number | null; items: PublicReview[] }

/** Published reviews, newest first (at most 100). Null when they cannot be read, so pages can leave them out. */
export const publicReviews = cache(async (): Promise<PublicReviews | null> => {
  try {
    const { data, error } = await serverSupabase({ tags: ["reviews"], revalidate: 600 }).rpc("public_reviews");
    return error ? null : (data as PublicReviews);
  } catch {
    return null;
  }
});
