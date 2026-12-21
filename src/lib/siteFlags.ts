"use client";

import { useSyncExternalStore } from "react";

type Mode = "loading" | "free" | "paid" | "paused" | "unknown";
let mode: Mode = "loading";
let pending: Promise<void> | undefined;
const listeners = new Set<() => void>();

export function refreshPricing() {
  if (pending) return pending;
  pending = fetch("/api/site", { cache: "no-store", signal: AbortSignal.timeout(10000) })
    .then(async response => {
      if (!response.ok) throw Error();
      const { free, payments } = await response.json();
      if (typeof free !== "boolean" || typeof payments !== "boolean") throw Error();
      mode = free ? "free" : payments ? "paid" : "paused";
    })
    .catch(() => { mode = "unknown"; })
    .finally(() => {
      pending = undefined;
      listeners.forEach(notify => notify());
    });
  return pending;
}

let timer: number;
function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    void refreshPricing();
    window.addEventListener("focus", refreshPricing);
    window.addEventListener("online", refreshPricing);
    timer = window.setInterval(() => {
      if (!document.hidden) void refreshPricing();
    }, 60000);
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshPricing);
      window.removeEventListener("online", refreshPricing);
    }
  };
}

export const usePricing = () => useSyncExternalStore(subscribe, () => mode, (): Mode => "loading");
export const useFreeMode = () => usePricing() === "free";
