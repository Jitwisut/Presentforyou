import LogoutButton from "@/components/admin/LogoutButton";
import Link from "@/components/FeedbackLink";
import { LogoFull } from "@/components/Doodles";
import AdminNav from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/adminAuth";
import { logout } from "../login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin({ page: true });
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-8">
      <header className="flex items-center justify-between gap-3 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="presentmellow — หน้าแรก"><LogoFull width={112} /></Link>
          <span className="rounded-full border-2 border-ink bg-lilac px-2.5 py-0.5 text-xs font-bold whitespace-nowrap">ADMIN</span>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          <span className="hidden min-w-0 truncate sm:block" title={admin.email}>{admin.email} · {admin.role === "owner" ? "เจ้าของ" : "ดูอย่างเดียว"}</span>
          <form action={logout}><LogoutButton /></form>
        </div>
      </header>
      <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6">
        <aside className="mb-5 lg:mb-0">
          <div className="lg:sticky lg:top-4"><AdminNav /></div>
        </aside>
        <main id="main-content" tabIndex={-1} className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
