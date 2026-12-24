import type { Metadata } from "next";
import LineShare from "@/components/line/LineShare";

export const metadata: Metadata = { title: "ส่งการ์ดทาง LINE | presentmellow", robots: { index: false, follow: false } };

const pick = (v: string | string[] | undefined) => (typeof v === "string" && /^[\w-]{4,80}$/.test(v) ? v : null);

/** Opened through https://liff.line.me/<LIFF_ID>/line/share?g=<slug> (or ?j=<invite token>; photobooth also &as=strip|photos) from a browser outside LINE. */
export default async function Page({ searchParams }: PageProps<"/line/share">) {
  const q = await searchParams;
  const g = pick(q.g);
  const j = pick(q.j);
  const as = q.as === "strip" || q.as === "photos" ? q.as : undefined;
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-4 py-10">
      <h1 className="font-display text-xl font-bold">ส่งการ์ดทาง LINE</h1>
      <LineShare target={q.g !== undefined && q.j !== undefined ? null : g ? { g, ...(as && { as }) } : j ? { j } : null} />
    </main>
  );
}
