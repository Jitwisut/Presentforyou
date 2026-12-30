"use client";

import { useEffect, useId, useState } from "react";
import { latestOrder, orderEnds } from "@/lib/orders";
import GiftCheckout from "./GiftCheckout";
import OrderStatus from "./OrderStatus";
import PackagePrice from "./PackagePrice";
import { saveErrorText, type GiftRow } from "@/lib/gifts";
import { formatThaiDate } from "@/lib/media";
import { timeLeft } from "@/lib/keep";
import { keepUntil, movesUp, orderPlan, PACKAGE_ORDERS, PACKAGES, type PaidPackage } from "@/lib/packages";
import { usePricing } from "@/lib/siteFlags";
import { supabase } from "@/lib/supabase";

/** Upgrade a gift that was already sent, from "ของขวัญของฉัน": the same link lives on, even some days after it ended. */
export default function KeepGift<P>({ gift, startOpen, onChange }: {
  gift: GiftRow<P>; startOpen: boolean; onChange: (row: GiftRow<P>) => void;
}) {
  const [open, setOpen] = useState(startOpen);
  const [picked, setPicked] = useState<PaidPackage>("lover");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kept, setKept] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const panel = useId();
  const free = usePricing() === "free";
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  // Darling is sold before sending only. Whoever opened its QR and then sent the gift still needs a way to hand in the slip.
  const [darling, setDarling] = useState(false);
  const starter = (gift.package ?? "starter") === "starter";
  useEffect(() => {
    if (!open || !starter || free) return;
    let active = true;
    latestOrder(gift.id).then((o) => {
      if (active && o?.plan === "pkg_darling" && !o.paid_at && orderEnds(o) > Date.now()) setDarling(true);
    }).catch(() => {}); // "โอนแล้ว? ตรวจรายการเดิม" below says when it cannot be checked
    return () => { active = false; };
  }, [open, starter, free, gift.id]);

  if (gift.status !== "sent" || !gift.expires_at) return null;
  // An order opened in the last minutes stays payable for a day, so its slip needs a way in (and an open QR must not vanish).
  const late = keepUntil(gift) <= now;
  const options = keepUntil(gift) + 86_400_000 > now ? movesUp(gift).filter((id) => id !== "darling" || darling) : [];
  const ends = Date.parse(gift.expires_at);
  const done = kept && <p role="status" className="sticker-sm mt-3 bg-mint p-3 text-sm font-bold">✓ เก็บไว้แล้ว ลิงก์เดิมเปิดได้ถึง {formatThaiDate(gift.expires_at)}</p>;
  if (!options.length || (late && free)) return done || null; // nobody has a slip to hand in while it is free

  const plan = options.includes(picked) ? picked : options[0];
  const had = gift.package && gift.package !== "starter" ? gift.package : null; // Lover or Darling, which only move to Forever
  const ended = ends <= now;
  const waiting = !!gift.unlock_at && Date.parse(gift.unlock_at) > now;

  const run = async (label: string, action: () => Promise<void>) => {
    if (busy) return;
    setBusy(label);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(saveErrorText(e));
    } finally {
      setBusy(null);
    }
  };
  // nothing to save here: the checkout only needs the gift as it is now
  const persist = async () => {
    const { data, error } = await supabase().from("gifts").select("*").eq("id", gift.id).single();
    if (error) throw error;
    return data as GiftRow<P>;
  };
  const update = (row: GiftRow<P>) => {
    if (row.package !== gift.package) {
      setKept(true);
      setOpen(false);
    }
    onChange(row);
  };

  return (
    <>
      {done}
      <div role="group" aria-label="เก็บของขวัญไว้ต่อ" className={`mt-3 rounded-2xl border-2 border-ink p-3 ${late || (had && !ended) ? "bg-white" : "bg-butter"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 basis-48 text-sm">
            {late ? <><b>หมดเวลาเก็บของขวัญชิ้นนี้แล้ว</b> ถ้าโอนไว้แล้ว เลือกแพ็กเดิมเพื่อแนบสลิปได้ถึง {formatThaiDate(new Date(keepUntil(gift) + 86_400_000).toISOString())} อย่าโอนซ้ำ</>
              : ended ? <><b>ลิงก์หมดอายุแล้ว</b> เปิดลิงก์เดิมกลับมาได้ถึง {formatThaiDate(new Date(keepUntil(gift)).toISOString())}</>
              : waiting ? <><b>ลิงก์จะอยู่ {PACKAGES[had ?? "starter"].duration}</b> หลังถึงเวลาเปิด</>
              : <><b>ลิงก์เหลืออีก {timeLeft(ends - now)}</b> แล้วจะเปิดไม่ได้</>}
          </p>
          <button className="btn btn-ghost bg-white px-4 py-2 text-sm" aria-expanded={open} aria-controls={panel} disabled={!!busy} onClick={() => setOpen(!open)}>
            {open ? "ปิด" : late ? "แนบสลิป" : ended ? "เปิดลิงก์กลับมา" : had ? "อัปเกรดเป็น Forever" : "เก็บไว้ให้นานขึ้น"}
          </button>
        </div>
        <div id={panel} hidden={!open} className="mt-3 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((id) => {
              const on = id === plan;
              return (
                <button key={id} type="button" aria-pressed={on} disabled={!!busy} onClick={() => setPicked(id)}
                  className={`rounded-2xl border-2 p-3 text-left transition disabled:opacity-50 ${on ? `border-ink ${PACKAGES[id].bg} shadow-[2px_3px_0_var(--color-ink)]` : "border-ink/25 bg-white hover:border-ink"}`}>
                  <span className="block font-display font-bold">{PACKAGES[id].name} {on && "✓"}</span>
                  <span className="block text-sm font-bold"><PackagePrice price={PACKAGE_ORDERS[orderPlan(id, gift)].price} /></span>
                  <span className="mt-1 block text-xs leading-5 text-ink-soft">ลิงก์เดิมเปิดได้อีก {PACKAGES[id].duration}{!had && " · ไม่มีโลโก้ presentmellow"}</span>
                </button>
              );
            })}
          </div>
          {!late && <p className="text-xs text-ink-soft">ผู้รับใช้ลิงก์เดิม ไม่ต้องส่งใหม่ {waiting ? "อายุนับจากเวลาเปิด" : "อายุนับใหม่ตั้งแต่ปลดล็อก"} · กล่องพิเศษ เอฟเฟกต์ ของแต่ง Forever และของขวัญซ่อน ใส่ได้ตอนแต่งก่อนส่งเท่านั้น</p>}
          <GiftCheckout key={plan} plan={plan} gift={gift} disabled={false} busy={busy} run={run} persist={persist} setGift={update} />
          {error && <p role="alert" className="alert-error text-sm">{error}</p>}
          <OrderStatus giftId={gift.id} sent />
        </div>
      </div>
    </>
  );
}
