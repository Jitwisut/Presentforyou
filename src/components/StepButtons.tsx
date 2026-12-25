"use client";

/** The back / next row at the end of a builder step. On the first step there is nothing to go back to. */
export default function StepButtons({ back, next, label }: { back?: () => void; next?: () => void; label?: string }) {
  return (
    <div className="flex gap-2 max-[22rem]:[&>button]:px-3">
      {back && <button className="btn btn-ghost shrink-0 whitespace-nowrap" onClick={back}>← ย้อนกลับ</button>}
      {next && <button className="btn btn-primary min-w-0 flex-1" onClick={next}>{label}{"\u00a0→"}</button>}
    </div>
  );
}
