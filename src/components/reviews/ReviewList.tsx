import Link from "@/components/FeedbackLink";
import { GIFT_TYPE_TH } from "@/lib/adminLabels";
import { publicReviews, type PublicReview } from "@/lib/reviews";

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="whitespace-nowrap font-bold">
      <span aria-hidden>{"★".repeat(rating)}{"☆".repeat(5 - rating)}</span>
      <span className="sr-only">{rating} จาก 5 ดาว</span>
    </span>
  );
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("th-TH-u-ca-gregory", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" });

export function ReviewList({ items }: { items: PublicReview[] }) {
  return (
    <ul className="space-y-4">
      {items.map(r => (
        <li key={r.id} className="sticker-sm space-y-2 bg-white p-4">
          <Stars rating={r.rating} />
          <blockquote className="leading-7 whitespace-pre-line [overflow-wrap:anywhere]">{r.body}</blockquote>
          <p className="text-sm text-ink-soft [overflow-wrap:anywhere]">
            <b className="text-ink">{r.name}</b> · ส่ง{GIFT_TYPE_TH[r.type] ?? "ของขวัญ"} · <time dateTime={r.date}>{day(r.date)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The newest reviews on another page. Shows nothing at all until there is a published review. */
export async function LatestReviews() {
  const reviews = await publicReviews();
  if (!reviews?.total) return null;
  return (
    <section id="reviews" className="scroll-mt-20 space-y-3 py-6">
      <h2 className="font-display text-2xl font-bold sm:text-3xl">รีวิวจากคนที่ส่งของขวัญจริง</h2>
      <p>เฉลี่ย {reviews.average} จาก 5 ดาว จาก {reviews.total} รีวิว</p>
      <ReviewList items={reviews.items.slice(0, 3)} />
      <Link href="/reviews" className="inline-flex min-h-11 items-center underline">อ่านรีวิวทั้งหมด</Link>
    </section>
  );
}
