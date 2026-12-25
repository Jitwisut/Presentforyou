"use client";

import { useEffect } from "react";
import { paidPackage } from "./packages";
import { showMark } from "./watermark";

/** In a builder, every step's preview and saved file follows the package on this draft, like the recipient's gift does. */
export function usePaidMark(gift: Parameters<typeof paidPackage>[0]) {
  const paid = !!paidPackage(gift);
  useEffect(() => {
    showMark(!paid);
    return () => showMark(true);
  }, [paid]);
}
