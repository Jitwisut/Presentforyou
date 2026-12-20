import type { MouseEvent } from "react";
import { START_EVENT } from "@/components/DropGrid";

/**
 * "เริ่มทำของขวัญ" on the home page: scroll to the product list and let the cards drop in.
 * Off the home page it does nothing, so the link navigates to /#products as usual.
 */
export function startGifts(e: MouseEvent, after?: () => void) {
  after?.();
  const target = document.getElementById("products");
  if (location.pathname !== "/" || !target) return;
  e.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.dispatchEvent(new Event(START_EVENT));
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  if (location.hash !== "#products") history.pushState(null, "", "/#products");
}
