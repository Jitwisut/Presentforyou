"use client";
import { useEffect, useEffectEvent } from "react";

/** Only explicit step changes create browser history entries. */
export function useStepHistory(step: number, change: (step: number) => void, count: number) {
  const restore = useEffectEvent((index: number) => {
    change(index);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-current="step"]')?.focus());
  });
  useEffect(() => {
    const path = location.pathname + location.search;
    const pop = (event: PopStateEvent) => {
      const index = event.state?.editorStep;
      if (location.pathname + location.search === path && Number.isInteger(index) && index >= 0 && index < count) restore(index);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [count]);
  return (index: number) => {
    if (index === step || index < 0 || index >= count) return;
    history.replaceState({ editorStep: step }, "", location.href);
    history.pushState({ editorStep: index }, "", "#step-" + (index + 1));
    change(index);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-current="step"]')?.focus());
  };
}
