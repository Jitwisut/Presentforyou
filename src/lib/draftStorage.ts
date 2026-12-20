"use client";

import { supabase } from "./supabase";

export async function draftKey(base: string, edit?: string | null) {
  const { data } = await supabase().auth.getSession();
  const user = data.session?.user;
  // Preserve the pre-account local guest draft. Server-backed work is restored
  // only after checking access to the corresponding row.
  const scope = user && !user.is_anonymous ? ":" + user.id : "";
  return { scoped: base + scope + (edit ? ":edit:" + edit : ""), account: user && !user.is_anonymous ? user.id : null };
}

export function writeLocalDraft(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("draft-stored"));
  } catch {
    window.dispatchEvent(new Event("draft-write-error"));
  }
}

export function watchDraft(key: string, onConflict: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key !== key && event.key !== key + ":schedule") return;
    onConflict();
    window.dispatchEvent(new Event("draft-conflict"));
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
