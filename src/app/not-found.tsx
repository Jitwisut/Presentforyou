import Header from "@/components/Header";
import Link from "next/link";

export const metadata = { title: "ไม่พบหน้า — presentmellow" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto my-auto max-w-lg space-y-5 px-5 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">404 · ไม่พบหน้านี้</h1>
        <p>ลองตรวจลิงก์อีกครั้ง หรือเลือกของขวัญจากหน้าแรก</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="btn btn-primary" href="/">กลับหน้าแรก</Link>
          <Link className="btn btn-ghost" href="/my">ของขวัญของฉัน</Link>
        </div>
      </main>
    </>
  );
}
