"use client";

import { useRef, useState } from "react";
import { confirmAction } from "@/components/ConfirmModal";
import { supabase } from "@/lib/supabase";
import { REVIEW_REASONS, type ReviewReason, type ReviewStatus } from "@/lib/reviewLabels";

export interface OwnReview { gift_id: string; rating: number; body: string; display_name: string; status: ReviewStatus; reason: ReviewReason | null }

/** Null when reviews cannot be read, e.g. before the database has them: the page then leaves them out. */
export async function loadOwnReviews(): Promise<OwnReview[] | null> {
  const { data, error } = await supabase().from("reviews").select("gift_id,rating,body,display_name,status,reason");
  return error ? null : (data as OwnReview[]);
}

function statusText(r: OwnReview) {
  if (r.status === "published") return "เผยแพร่แล้ว ขอบคุณที่เล่าให้ฟัง";
  if (r.status === "hidden") return `ไม่ได้เผยแพร่ เพราะ${r.reason ? REVIEW_REASONS[r.reason] : "ไม่ตรงเงื่อนไข"} แก้ไขแล้วส่งใหม่ได้`;
  return "ได้รับรีวิวแล้ว จะแสดงหลังทีมงานอ่าน";
}

export default function ReviewBox({ giftId, review, onChange }: { giftId: string; review?: OwnReview; onChange: (review: OwnReview | null) => void }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [body, setBody] = useState(review?.body ?? "");
  const [name, setName] = useState(review?.display_name ?? "");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const ready = rating > 0 && body.trim().length >= 10 && !!name.trim() && agreed;

  const run = async (work: () => Promise<void>, failed: string) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try { await work(); } catch { setError(failed); } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const save = () => run(async () => {
    const { data, error } = await supabase().rpc("submit_review", { p_gift: giftId, p_rating: rating, p_body: body, p_name: name });
    if (error) throw error;
    setAgreed(false);
    onChange(data as OwnReview);
  }, "ส่งรีวิวไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่");

  const remove = async () => {
    if (!await confirmAction("ลบรีวิวนี้? กู้คืนไม่ได้ แต่เขียนใหม่ได้")) return;
    await run(async () => {
      const { error } = await supabase().from("reviews").delete().eq("gift_id", giftId).select("gift_id").single();
      if (error) throw error;
      setRating(0);
      setBody("");
      setName("");
      setAgreed(false);
      onChange(null);
    }, "ลบรีวิวไม่สำเร็จ กรุณาลองใหม่");
  };

  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-bold">{review ? `รีวิวของคุณ (${review.rating} ดาว)` : "เขียนรีวิว"}</summary>
      <p role="status" className={review ? "mt-2" : "sr-only"}>{review ? statusText(review) : ""}</p>
      <form className="mt-2 space-y-3 rounded-2xl bg-butter/60 p-3" onSubmit={event => { event.preventDefault(); if (ready) void save(); }}>
        <fieldset disabled={busy}>
          <legend className="font-bold">ให้กี่ดาว?</legend>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5].map(n => (
              <label key={n} className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-full border-2 border-ink px-2 font-bold focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-lilac-deep ${rating === n ? "bg-butter-deep" : "bg-white"}`}>
                <input type="radio" name={`rating-${giftId}`} value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                {n}<span aria-hidden>★</span><span className="sr-only">ดาว</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">ใช้แล้วเป็นอย่างไรบ้าง? (10–600 ตัวอักษร)
          <textarea className="field" rows={4} minLength={10} maxLength={600} required readOnly={busy} value={body} onChange={e => setBody(e.target.value)} />
        </label>
        <label className="block">ชื่อที่ให้แสดง (ใช้ชื่อเล่นได้)
          <input className="field" maxLength={40} required readOnly={busy} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="size-5 shrink-0" checked={agreed} disabled={busy} onChange={e => setAgreed(e.target.checked)} />
          <span>ยินยอมให้แสดงชื่อนี้ คะแนน ข้อความ ชนิดของขวัญ และวันที่บนเว็บ</span>
        </label>
        <p className="text-ink-soft">เนื้อหาในของขวัญและชื่อผู้รับจะไม่แสดง {review?.status === "published" && "ถ้าแก้ไข รีวิวจะหยุดแสดงจนกว่าทีมงานจะอ่านอีกครั้ง "}หากลบของขวัญชิ้นนี้ รีวิวจะถูกลบด้วย</p>
        {error && <p role="alert" className="alert-error">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary px-4 py-2" disabled={!ready || busy} aria-busy={busy}>{busy ? "กำลังบันทึก…" : review ? "ส่งรีวิวที่แก้แล้ว" : "ส่งรีวิว"}</button>
          {review && <button type="button" className="chip btn-danger" disabled={busy} onClick={() => void remove()}>ลบรีวิว</button>}
        </div>
      </form>
    </details>
  );
}
