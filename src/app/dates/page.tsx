import type { Metadata } from "next";
import Header from "@/components/Header";
import LineDates from "@/components/line/LineDates";
import { privatePage } from "@/lib/seo/site";

export const metadata: Metadata = { title: "วันสำคัญของฉัน | presentmellow", robots: privatePage };
export default function Page() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-xl space-y-4 px-4 pb-20 pt-6 sm:pt-8">
        <h1 className="font-display text-3xl font-bold">วันสำคัญของฉัน</h1>
        <p className="text-ink-soft">จดวันเกิดหรือวันครบรอบไว้ แล้วเราจะเตือนใน LINE ล่วงหน้าทุกปี</p>
        <LineDates />
      </main>
    </>
  );
}
