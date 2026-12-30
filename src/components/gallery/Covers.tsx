"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import s from "./gallery.module.css";

const parts = {
  countdown: ["sky"], grow: ["pot", "stem", "leaves", "bloom"], card: ["card", "inside"],
  jar: ["jar"], globe: ["globe"], christmas: ["tree"], bouquet: ["bouquet"],
  cake: ["cake"], crochet: ["doll"], photobooth: ["booth"], ask: ["ask"],
} as const;
type Gift = keyof typeof parts;
type Part = typeof parts[Gift][number];
const variants = [0, 1, 2, 3, 4, 5];
type Pair = { images: [number, number]; active: 0 | 1 };
type Choices = Partial<Record<Part, Pair>>;
const initial: Pair = { images: [0, 0], active: 0 };
const Selection = createContext<Choices>({});
const Controls = createContext({ paused: false, toggle: () => {} });

export function source(part: Part, index: number) {
  if (!index && (part === "bouquet" || part === "cake" || part === "doll"))
    return `/hero/${part === "doll" ? "bear" : part}.webp`;
  return `/gallery/sets/${part}-${index}.webp`;
}

// Each visible gift has its own deadline. Serialize swaps so nearby tiles
// never compete, even after a scroll brings a whole new row into view.
export function Covers({ children }: { children: ReactNode }) {
  const [selected, select] = useState<Choices>({});
  const latest = useRef<Choices>({});
  const remaining = useRef<Partial<Record<Gift, number[]>>>({});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || !("IntersectionObserver" in window)) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = matchMedia("(hover: hover)");
    const visible = new Map<HTMLElement, Gift>();
    const due = new Map<Gift, number>();
    let timer = 0, disposed = false, loading = false, resumeAt = 0;

    function eligible(el: HTMLElement) {
      return !el.matches(":focus-within, :active") && !(mouse.matches && el.matches(":hover"))
        && getComputedStyle(el).visibility === "visible";
    }

    function schedule() {
      window.clearTimeout(timer);
      if (disposed || loading || document.hidden || calm.matches || !visible.size) return;
      const now = performance.now();
      const first = Math.min(...due.values());
      timer = window.setTimeout(swap, Math.max(500, first - now, resumeAt - now));
    }

    async function swap() {
      const now = performance.now();
      if (now < resumeAt) return schedule();
      const ready = [...visible].filter(([el, gift]) => (due.get(gift) ?? Infinity) <= now && eligible(el));
      const entry = ready[Math.floor(Math.random() * ready.length)];
      if (!entry) return schedule();
      const [el, gift] = entry;
      const layers = parts[gift];
      const pair = latest.current[layers[0]] ?? initial;
      const current = pair.images[pair.active];
      // Show the entire collection before revisiting a design.
      const pool = remaining.current[gift] ?? variants.filter(index => index !== current);
      const choices = pool.filter(index => index !== current);
      const next = choices[Math.floor(Math.random() * choices.length)];
      loading = true;
      try {
        // A plant's pot, stem, leaves and blooms must all be ready together.
        await Promise.all(layers.map(part => {
          const image = new window.Image();
          image.fetchPriority = "low";
          image.decoding = "async";
          image.src = source(part, next);
          return image.decode();
        }));
        if (disposed || document.hidden || calm.matches || !visible.has(el) ||
            performance.now() < resumeAt || !eligible(el)) return;
        remaining.current[gift] = pool.length === 1 ? variants : pool.filter(index => index !== next);
        const updated = { ...latest.current };
        const staged = { ...latest.current };
        const replacement: Pair = pair.active
          ? { images: [next, current], active: 0 }
          : { images: [current, next], active: 1 };
        for (const part of layers) {
          updated[part] = replacement;
          staged[part] = { images: replacement.images, active: pair.active };
        }
        latest.current = updated;
        // Put the new picture in place unseen, then fade it in, so both pictures cross-fade
        // and a later design is not measured as the page's main content still loading.
        select(staged);
        requestAnimationFrame(() => requestAnimationFrame(() => { if (!disposed) select(updated); }));
        resumeAt = performance.now() + 1500;
      } catch {
        // Keep the current artwork if any layer fails to load.
      } finally {
        loading = false;
        if (due.has(gift)) due.set(gift, performance.now() + 5500 + Math.random() * 4500);
        schedule();
      }
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const gift = (el.dataset.gift ?? el.dataset.preview) as Gift;
        if (!(gift in parts)) continue;
        if (entry.intersectionRatio >= .25) {
          visible.set(el, gift);
          if (!due.has(gift)) due.set(gift, performance.now() + 2800 + Math.random() * 4000);
        } else {
          visible.delete(el);
          if (![...visible.values()].includes(gift)) due.delete(gift);
        }
      }
      schedule();
    }, { threshold: .25 });

    document.querySelectorAll<HTMLElement>("#products [data-gift], [data-preview]").forEach(el => observer.observe(el));
    const scroll = () => { resumeAt = Math.max(resumeAt, performance.now() + 850); };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    calm.addEventListener("change", schedule);
    return () => {
      disposed = true;
      observer.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", schedule);
      calm.removeEventListener("change", schedule);
    };
  }, [paused]);

  return (
    <Controls.Provider value={{ paused, toggle: () => setPaused(value => !value) }}>
      <Selection.Provider value={selected}>{children}</Selection.Provider>
    </Controls.Provider>
  );
}

export function CoverPlayback() {
  const { paused, toggle } = useContext(Controls);
  const label = paused ? "เล่นภาพต่อ" : "หยุดสลับภาพ";
  return (
    <button type="button" className={s.switcher} onClick={toggle} title={label}>
      <svg aria-hidden viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
        <path d={paused ? "M6 3v18l15-9Z" : "M5 4h5v16H5zM14 4h5v16h-5z"} />
      </svg>
      {label}
    </button>
  );
}

export function useVariant(part: Part) {
  return useContext(Selection)[part] ?? initial;
}

/** The first pictures also come in a 640 px copy, which is enough for a phone. */
const firstSizes = "(max-width: 47.999rem) 20rem, 45vw";
const firstWidth = { bouquet: 1059, cake: 1246, doll: 673 } as const;

export function HeroCover({ part }: { part: "bouquet" | "cake" | "doll" }) {
  const { images, active } = useVariant(part);
  return images.map((index, i) => {
    const src = source(part, index);
    return (
      // Only the bouquet is on screen when the page opens. The other two wait behind it.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={i} src={src} alt="" draggable={false} decoding="async"
        srcSet={index ? undefined : `${src.replace(".webp", "-640.webp")} 640w, ${src} ${firstWidth[part]}w`}
        sizes={index ? undefined : firstSizes}
        className={s.variant} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", color: "transparent", opacity: Number(active === i) }}
        loading={part === "bouquet" && active === i ? "eager" : "lazy"} fetchPriority={part === "bouquet" ? (i ? "auto" : "high") : "low"} />
    );
  });
}

export function Render({ part, ...props }: SVGProps<SVGImageElement> & { part: Part }) {
  const { images, active } = useVariant(part);
  return images.map((index, i) => (
    <image key={i} className={s.variant} href={source(part, index)} opacity={Number(active === i)} {...props} />
  ));
}
