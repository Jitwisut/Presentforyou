import { useEffect, useRef } from "react";

/** Keeps the active item of a sideways-scrolling bar in the middle of it, also after the bar or its text changes size. */
export function useCenterActive<E extends HTMLElement>(selector: string, value: unknown) {
  const ref = useRef<E>(null);
  useEffect(() => {
    const bar = ref.current!;
    const center = () => {
      const active = bar.querySelector<HTMLElement>(selector);
      if (!active || bar.scrollWidth <= bar.clientWidth) return;
      bar.scrollLeft += active.getBoundingClientRect().left - bar.getBoundingClientRect().left + (active.offsetWidth - bar.clientWidth) / 2;
    };
    const resize = new ResizeObserver(center);
    resize.observe(bar);
    // web fonts widen the labels without resizing the bar itself
    for (const item of bar.children) resize.observe(item);
    return () => resize.disconnect();
  }, [selector, value]);
  return ref;
}
