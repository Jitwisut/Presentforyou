import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/Header";
import AccountPanel from "@/components/auth/AccountPanel";

export const metadata: Metadata = { title: "บัญชีของฉัน | presentmellow", robots: { index: false, follow: false } };
export default function Page() {
  return (
    <>
      <Header compact container="max-w-md px-4" />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-md px-4 pb-16 pt-4">
        <Suspense fallback={<p className="text-center text-ink-soft">กำลังโหลด…</p>}>
          <AccountPanel />
        </Suspense>
      </main>
    </>
  );
}
