"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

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
export async function ensureUser() {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (data.session?.user) return data.session.user;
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

export async function uploadMedia(file: Blob, ext: string) {
  const user = await ensureUser();
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase().storage.from("gift-media").upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  return publicMediaUrl(path);
}
