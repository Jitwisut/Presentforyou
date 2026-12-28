import Image from "next/image";
import Link from "./FeedbackLink";
import Thai from "./Thai";

/** One entry of a list of pages: picture beside the words on a phone, above them where cards sit in columns. */
export default function IdeaCard({ href, image, alt, first, size = "sm:size-36", color, label, heading, as: Heading = "h2" }: {
  href: string; image: string; alt: string;
  /** The first picture is likely the largest thing on screen: load it at once. */
  first: boolean;
  size?: string; color: string; label: string; heading: string;
  /** Heading level: h3 when the list has a heading of its own. */
  as?: "h2" | "h3";
}) {
  return (
    <Link href={href} className={`sticker flex h-full items-center gap-4 p-4 transition hover:-translate-y-1 sm:flex-col sm:items-stretch sm:p-5 ${color}`}>
      <Image src={image} alt={alt} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} width={144} height={144}
        className={`size-20 shrink-0 object-contain sm:mx-auto ${size}`} unoptimized />
      <div className="min-w-0">
        <span className="block text-xs font-bold text-ink-soft">{label}</span>
        <Heading className="mt-1 font-display text-lg font-bold sm:text-xl"><Thai>{heading}</Thai></Heading>
      </div>
    </Link>
  );
}
