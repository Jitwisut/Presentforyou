"use client";
import { useEffect } from "react";
import { getLiff, liffAutoSignIn, wantsLiff } from "@/lib/liff";

/**
 * Starts LIFF on pages opened inside LINE (and on liff.line.me landings, so LIFF can forward `liff.state` to the
 * real page), then signs the visitor in with LINE. Renders nothing; does nothing when NEXT_PUBLIC_LIFF_ID is unset.
 */
export default function LiffBridge() {
  useEffect(() => {
    if (!wantsLiff()) return;
    getLiff()
      .then((liff) => liff && liffAutoSignIn(liff))
      .catch((e) => console.warn("LINE sign-in skipped", e));
  }, []);
  return null;
}
