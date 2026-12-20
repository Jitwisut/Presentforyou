"use client";
import { useEffect, useRef } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

/** The LINE display name of a user who signed in with LINE, or "" for everyone else. */
export function lineNameOf(user: User | null | undefined) {
  if (!user || user.is_anonymous || !user.app_metadata?.line_sub) return "";
  const name = user.user_metadata?.username;
  return typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, 40) : "";
}

/**
 * Pre-fills a group-gift name field with the visitor's LINE name once it is known (LINE sign-in can finish
 * after the page loads). `fill` should only write into an empty field, so a name the visitor typed is kept.
 */
export function useLineName(fill: (name: string) => void) {
  const latest = useRef(fill);
  useEffect(() => {
    latest.current = fill;
  });
  useEffect(() => {
    const sb = supabase();
    let done = false;
    const check = (user: User | null | undefined) => {
      const name = lineNameOf(user);
      if (done || !name) return;
      done = true;
      latest.current(name);
    };
    sb.auth.getSession().then(({ data }) => check(data.session?.user));
    const { data } = sb.auth.onAuthStateChange((_event, session) => check(session?.user));
    return () => data.subscription.unsubscribe();
  }, []);
}
