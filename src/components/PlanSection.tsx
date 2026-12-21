"use client";

import { useEffect, useState } from "react";
import GiftCheckout from "./GiftCheckout";
import type { GiftRow } from "@/lib/gifts";
import { PACKAGES, PACKAGE_IDS, paidPackage, unlockedWord, type PackageId } from "@/lib/packages";
import { useFreeMode } from "@/lib/siteFlags";

let enabledCache: boolean | null = null;

/** Whether PromptPay checkout is open (the admin can switch it off): null until known. */
export function usePaymentsState() {
  const [enabled, setEnabled] = useState<boolean | null>(enabledCache);
  useEffect(() => {
    if (enabledCache !== null) return;
    let alive = true;
    fetch("/api/ask/payment", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        enabledCache = !!d.enabled;
        if (alive) setEnabled(enabledCache);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return enabled;
}

/** Whether PromptPay checkout is open; false until known. */
export const usePaymentsEnabled = () => usePaymentsState() ?? false;

/**
 * Package choice for a send step. `minimum` = the lowest package that can be sent (the snow globe needs Lover).
 * `needsPayment` means the sender picked a paid package that is not unlocked yet: hide the send button.
 */
export function usePackage<P>(gift: GiftRow<P> | null, minimum: PackageId = "starter") {
  const [picked, setPicked] = useState<PackageId>(minimum === "starter" ? "starter" : minimum);
  const paid = paidPackage(gift);
  const sent = gift?.status === "sent";
  const selected = picked === "starter" && minimum !== "starter" ? minimum : picked;
  const needsPayment = !sent && !paid && selected !== "starter";
  const blocked = !sent && !paid && selected === "starter" && minimum !== "starter";
  const duration = paid ? paid.duration : PACKAGES[selected].duration;
  return { picked: selected, setPicked, paid, needsPayment, blocked, duration, minimum };
}

export default function PlanSection<P>({ gift, plan, persist, setGift, run, busy, disabled = false }: {
  gift: GiftRow<P> | null;
  plan: ReturnType<typeof usePackage<P>>;
  persist: () => Promise<GiftRow<P>>;
  setGift: (row: GiftRow<P>) => void;
  run: (label: string, action: () => Promise<void>) => Promise<void>;
  busy: string | null;
  disabled?: boolean;
}) {
  const enabled = usePaymentsEnabled();
  const free = useFreeMode();
  if (gift?.status === "sent") return null;
  if (plan.paid) {
    return <p className="sticker-sm bg-mint p-3 text-sm font-bold">✓ {unlockedWord(plan.paid)} · {plan.paid.name} · ลิงก์เปิดได้ {plan.paid.duration}</p>;
  }
  const order = PACKAGE_IDS;
  return (
    <section className="space-y-2">
      <h3 className="font-bold">เลือกแพ็กเกจ</h3>
      <p className="text-xs text-ink-soft">{free ? "ช่วงนี้ส่งฟรีทุกแพ็ก ไม่ต้องโอน" : "จ่ายครั้งเดียวต่อของขวัญ"} · ผู้รับเปิดดูฟรี · เริ่มนับเวลาเมื่อถึงเวลาเปิด</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {order.map((id) => {
          const item = PACKAGES[id];
          const locked = id === "starter" && plan.minimum !== "starter";
          const on = id === plan.picked;
          return (
            <button key={id} type="button" aria-pressed={on} disabled={!!busy || locked}
              onClick={() => plan.setPicked(id)}
              className={`rounded-2xl border-2 p-3 text-left transition disabled:opacity-50 ${on ? `border-ink ${item.bg} shadow-[2px_3px_0_var(--color-ink)]` : "border-ink/25 bg-white hover:border-ink"}`}>
              <span className="block font-display font-bold">{item.name} {on && "✓"}</span>
              <span className="block text-sm font-bold">
                {item.price && free ? <><s className="font-normal text-ink-soft">{item.price} ฿</s> ฟรี</> : item.price ? item.price + " ฿" : "ฟรี"} · {item.duration}
              </span>
              <ul className="mt-1 space-y-0.5 text-xs leading-5 text-ink-soft">
                {item.perks.map((t) => <li key={t}>• {t}</li>)}
              </ul>
              {locked && <span className="mt-1 block text-xs font-bold">ส่งได้ตั้งแต่ Lover ขึ้นไป</span>}
            </button>
          );
        })}
      </div>
      {plan.picked !== "starter" && (
        <GiftCheckout key={plan.picked} plan={plan.picked} enabled={enabled} free={free} disabled={disabled} busy={busy} run={run} persist={persist} setGift={setGift} />
      )}
    </section>
  );
}
