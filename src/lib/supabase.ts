"use client";

import { createBrowserClient } from "@supabase/ssr";
import { isAuthApiError, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabase() {
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return client;
}

/**
 * Senders get a silent anonymous account the first time they send, so "My gifts" works without
 * a sign-up form. (Later it can be upgraded to email/LINE login and keep the same user id.)
 */
let verified: Promise<"ok" | "gone" | "unknown"> | null = null;

/** Only these mean the stored account really no longer exists (e.g. a local DB reset). */
const GONE_CODES = new Set(["user_not_found", "bad_jwt", "session_not_found"]);

export async function ensureUser() {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (data.session?.user) {
    // check once per page load that the stored session still has an account behind it
    verified ??= sb.auth.getUser().then(({ data: u, error }) => {
      if (!error && u.user) return "ok";
      if (isAuthApiError(error) && (error.status === 401 || error.status === 403 || GONE_CODES.has(error.code ?? ""))) return "gone";
      return "unknown";
    });
    const state = await verified;
    if (state !== "gone") {
      // network hiccup / auth outage: keep the session (anonymous accounts can't be recovered) and re-check next time
      if (state === "unknown") verified = null;
      return data.session.user;
    }
    verified = null;
    await sb.auth.signOut({ scope: "local" });
  }
  const { data: signed, error } = await sb.auth.signInAnonymously();
  if (error) throw error;
  return signed.user!;
}

export async function currentUserId() {
  const { data } = await supabase().auth.getSession();
  return data.session?.user.id ?? null;
}

export function publicMediaUrl(path: string) {
  return supabase().storage.from("gift-media").getPublicUrl(path).data.publicUrl;
}

/** Upload into the caller's own folder; returns the storage path and its public URL. */
export async function uploadMediaPath(file: Blob, ext: string) {
  const user = await ensureUser();
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase().storage.from("gift-media").upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  return { path, url: publicMediaUrl(path) };
}

export async function uploadMedia(file: Blob, ext: string) {
  return (await uploadMediaPath(file, ext)).url;
}
