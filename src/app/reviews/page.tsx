import type { Metadata } from "next";
import Link from "@/components/FeedbackLink";
import Header from "@/components/Header";
import { Graph } from "@/components/seo/Graph";
import { SiteFooter, Trail } from "@/components/seo/Content";
import { ReviewList } from "@/components/reviews/ReviewList";
import { REVIEW_REASONS } from "@/lib/reviewLabels";
import { publicReviews } from "@/lib/reviews";
import { contact } from "@/lib/seo/catalog";
import { metadataFor } from "@/lib/seo/site";

export const revalidate = 600;

/** Search engines are asked to skip the page while it has no reviews to read. */
export async function generateMetadata(): Promise<Metadata> {
  const metadata = metadataFor("/reviews");
  return (await publicReviews())?.total ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default async function Reviews() {
  const reviews = await publicReviews();
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
        <Graph path="/reviews" />
        <Trail path="/reviews" />
        <h1 className="font-display text-3xl font-bold">รีวิว presentmellow จากผู้ใช้จริง</h1>
        {reviews?.total ? (
          <>
            <p data-speakable className="leading-7">
              คนที่ส่งของขวัญผ่าน presentmellow ให้คะแนนเฉลี่ย <b>{reviews.average} จาก 5 ดาว</b> จากทั้งหมด {reviews.total} รีวิว
              {reviews.total > reviews.items.length && ` หน้านี้แสดง ${reviews.items.length} รีวิวล่าสุด`}
            </p>
            <ReviewList items={reviews.items} />
          </>
        ) : (
          <div className="sticker bg-butter p-6 text-center">
            <p className="font-bold">{reviews ? "ยังไม่มีรีวิวที่เผยแพร่" : "ตอนนี้โหลดรีวิวไม่ได้ กรุณากลับมาดูใหม่"}</p>
            {reviews && <p className="mt-1">ถ้าคุณเคยส่งของขวัญแล้ว มาเขียนเป็นคนแรกได้เลย</p>}
          </div>
        )}

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-bold">เขียนรีวิวได้ที่ไหน?</h2>
          <p className="leading-7">เปิด <Link href="/my" className="underline">ของขวัญของฉัน</Link> ในเบราว์เซอร์หรือบัญชีที่ใช้ทำของขวัญ แล้วกด “เขียนรีวิว” ใต้ชิ้นที่ส่งแล้ว รีวิวได้ชิ้นละหนึ่งครั้ง กลับมาแก้หรือลบได้ โดยหน้านี้จะเปลี่ยนตามภายในประมาณ 20 นาที</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-bold">เราดูแลรีวิวอย่างไร?</h2>
          <ul className="list-disc space-y-2 pl-6 leading-7">
            <li>เขียนได้เฉพาะคนที่สร้างและส่งของขวัญผ่านเว็บแล้ว ระบบตรวจให้ก่อนรับรีวิว</li>
            <li>ทีมงานอ่านก่อนเผยแพร่ แต่แก้ข้อความหรือคะแนนของผู้รีวิวไม่ได้</li>
            <li>เราไม่แสดงรีวิวเฉพาะเมื่อ{Object.values(REVIEW_REASONS).join(", ")} รีวิวที่ให้ดาวน้อยแสดงตามปกติ</li>
            <li>คะแนนเฉลี่ยคิดจากทุกรีวิวที่เผยแพร่</li>
          </ul>
          <p className="leading-7">พบรีวิวที่ไม่เหมาะสม แจ้งได้ที่ <a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a></p>
        </section>
      </main>
      <SiteFooter path="/reviews" />
    </>
  );
}
