import Link from "@/components/FeedbackLink";
import { redirect } from "next/navigation";
import { LogoFull } from "@/components/Doodles";
import LoginForm from "@/components/admin/LoginForm";
import { adminUser, getAdmin, adminReturn } from "@/lib/adminAuth";

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const next = adminReturn((await searchParams).next);
  if (await getAdmin()) redirect(next);
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" aria-label="presentmellow — หน้าแรก" className="mx-auto mb-6"><LogoFull width={140} /></Link>
      <div className="sticker bg-white p-5 sm:p-6">
        <h1 className="font-display text-2xl font-bold">เข้าสู่ระบบผู้ดูแล</h1>
        <p className="mb-5 mt-1 text-sm text-ink-soft">สำหรับเจ้าของและผู้ดูแลเว็บเท่านั้น</p>
        {await adminUser() && <p role="alert" className="alert-error mb-4">บัญชีนี้เข้าใช้งานส่วนผู้ดูแลไม่ได้ กรุณาสลับบัญชีหรือ<Link className="underline" href="/">กลับหน้าแรก</Link></p>}
        <LoginForm next={next} />
      </div>
    </main>
  );
}
