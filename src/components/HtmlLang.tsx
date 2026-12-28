"use client";

import { useEffect } from "react";

/** The root layout is Thai. This tells the browser and screen readers when the page is in another language. */
export default function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const before = root.lang;
    root.lang = lang;
    return () => { root.lang = before; };
  }, [lang]);
  return null;
}
