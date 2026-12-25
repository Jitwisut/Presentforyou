"use client";

import { useEffect, useState, type ReactNode, type RefObject } from "react";
import css from "./StickyPreview.module.css";

/**
 * The live preview beside a gift's dressing controls. On a phone it sits above them and stays in view while dressing:
 * on a strip as wide as the page, so nothing shows through beside it, and only until `controls` has scrolled by, so it
 * never covers the packages and prices that follow.
 */
export default function StickyPreview({ dressing, controls, children }: {
  dressing: boolean; controls: RefObject<HTMLElement | null>; children: ReactNode;
}) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    // the controls count as passed once they have left the lower half of the screen
    const seen = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "-50% 0px 0px" });
    seen.observe(controls.current!);
    return () => seen.disconnect();
  }, [controls]);
  return <div className={`${css.preview} ${dressing ? css.dressing : ""} ${dressing && near ? css.pinned : ""}`}>{children}</div>;
}
