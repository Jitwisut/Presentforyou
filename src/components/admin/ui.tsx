import type { ReactNode } from "react";

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink-soft">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, sub, children, className = "" }: { title?: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`sticker min-w-0 bg-white p-4 sm:p-5 ${className}`}>
      {title && (
        <div className="mb-3">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {sub && <p className="text-sm text-ink-soft">{sub}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({ children, bg }: { children: ReactNode; bg: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold ${bg}`}>{children}</span>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border-2 border-dashed border-ink bg-butter px-3 py-2 text-sm">{children}</p>;
}

/** Wide tables scroll sideways inside their card instead of widening the page. */
export function TableWrap({ children, min = "min-w-[640px]" }: { children: ReactNode; min?: string }) {
  return (
    <div role="region" aria-label="ตารางข้อมูล เลื่อนซ้ายขวาเพื่อดูทุกคอลัมน์" tabIndex={0} className="-mx-1 overflow-x-auto px-1">
      <p className="mb-2 text-xs sm:hidden">เลื่อนซ้ายขวาเพื่อดูทุกคอลัมน์</p>
      <table className={`w-full border-separate border-spacing-0 text-left text-sm ${min}`}>{children}</table>
    </div>
  );
}
export const th = "border-b-2 border-ink px-2 py-2 text-xs font-bold text-ink-soft whitespace-nowrap";
export const td = "border-b border-ink/15 px-2 py-2.5 align-middle";

export function ErrorPanel({ message }: { message: string }) {
  return (
    <div role="alert" className="sticker bg-pink p-4 text-sm">
      <b>แสดงข้อมูลไม่ได้</b>
      <p className="mt-1">{message}</p>
      <form><button className="chip mt-2">ลองใหม่</button></form>
    </div>
  );
}
