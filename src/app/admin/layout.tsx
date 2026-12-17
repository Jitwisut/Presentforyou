import type { Metadata } from "next";
import Link from "next/link";
import { LogoFull } from "@/components/Doodles";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: "ผู้ดูแลระบบ (ตัวอย่าง) — presentforyou",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-8">
      <header className="flex items-center justify-between gap-3 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="presentforyou — หน้าแรก"><LogoFull width={112} /></Link>
          <span className="rounded-full border-2 border-ink bg-lilac px-2.5 py-0.5 text-xs font-bold">ADMIN</span>
        </div>
        <Link href="/" className="text-sm font-semibold underline">ดูหน้าเว็บ</Link>
      </header>
      <p className="mb-5 rounded-2xl border-2 border-dashed border-ink bg-butter px-3 py-2 text-sm" role="note">
        <b>หน้าตัวอย่าง</b> · ข้อมูลทั้งหมดเป็นข้อมูลจำลอง ยังไม่เชื่อมฐานข้อมูล ยังไม่มีระบบล็อกอินผู้ดูแล และปุ่มบันทึกยังไม่ส่งข้อมูลไปที่ไหน
      </p>
      <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6">
        <aside className="mb-5 lg:mb-0">
          <div className="lg:sticky lg:top-4"><AdminNav /></div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
