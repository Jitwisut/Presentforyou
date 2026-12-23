import { MARK } from "@/lib/watermark";

/** Small brand mark in the corner of a gift's stage. Decorative: it never takes taps and screen readers skip it. */
export default function Watermark({ className = "bottom-1 right-2 w-24" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- same file the saved pictures use, so it is downloaded once
  return <img src={MARK.src} width={MARK.w} height={MARK.h} alt="" aria-hidden draggable={false} className={`pointer-events-none absolute h-auto select-none opacity-90 ${className}`} />;
}
