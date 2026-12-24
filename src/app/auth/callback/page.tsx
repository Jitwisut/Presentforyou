import type { Metadata } from "next";
import { Suspense } from "react";
import Callback from "@/components/auth/Callback";

export const metadata: Metadata = { title: "กำลังเข้าสู่ระบบ | presentmellow", robots: { index: false, follow: false } };
export default function Page() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto grid min-h-svh w-full max-w-md place-items-center px-4">
      <Suspense fallback={<p>กำลังเข้าสู่ระบบ…</p>}>
        <Callback />
      </Suspense>
    </main>
  );
}
