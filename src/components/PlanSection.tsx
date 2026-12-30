"use client";

import { useState } from "react";
import Link from "./FeedbackLink";
import GiftCheckout from "./GiftCheckout";
import type { GiftRow } from "@/lib/gifts";
import { atLeast, hidesSecond, PACKAGES, packagesOf, paidPackage, unlockedWord, upgradesFor, type PackageId } from "@/lib/packages";
import { changeExtras, hasExtras, useForever } from "@/lib/forever";
import { confirmAction } from "./ConfirmModal";
import { DEFAULT_SECOND } from "@/lib/second";
import ForeverPicker, { PaidExtras } from "./forever/ForeverPicker";
import SecondPicker from "./forever/SecondPicker";
import PackagePrice from "./PackagePrice";
import FreeDraftNote from "./FreeDraftNote";
import { usePricing } from "@/lib/siteFlags";

/**
 * Package choice for a send step. `minimum` = the lowest package that can be sent (the snow globe needs Lover).
 * `needsPayment` means the sender picked a paid package that is not unlocked yet: hide the send button.
 */
export function usePackage<P>(gift: GiftRow<P> | null, minimum: PackageId = "starter") {
  const [picked, setPicked] = useState<PackageId>(minimum === "starter" ? "starter" : minimum);
  const { extras, type } = useForever();
  const special = hasExtras(extras), second = hidesSecond(type) ? extras.second : null;
  const paid = paidPackage(gift);
  const sent = gift?.status === "sent";
  // a special box, effect or item is only sent with Forever, a second gift with Darling or Forever
  const least: PackageId = special ? "forever" : second ? "darling" : minimum;
  const selected = atLeast(picked, least) ? picked : least;
  const needsPayment = !sent && !paid && selected !== "starter";
  const blocked = !sent && !paid && selected === "starter" && minimum !== "starter";
  const duration = paid ? paid.duration : PACKAGES[selected].duration;
  /** Taking a smaller package means leaving the extras out, so ask first. */
  const pick = async (id: PackageId) => {
    const noSpecial = special && id !== "forever", noSecond = !!second && !atLeast(id, "darling");
    // the bear that came with picking Darling is not the sender's own choice yet
    const chosen = second && (second.kind !== DEFAULT_SECOND.kind || second.pick !== DEFAULT_SECOND.pick || !!second.note.trim());
    const lost = [noSpecial && "ของพิเศษ", noSecond && chosen && "ของขวัญซ่อน"].filter(Boolean).join("และ");
    if (lost && !(await confirmAction(`แพ็ก ${PACKAGES[id].name} ใส่${lost}ไม่ได้ เอา${lost}ที่เลือกไว้ออกไหม?`))) return;
    changeExtras({
      ...(noSpecial && { box: null, seal: "", effect: null, item: false }),
      ...(noSecond && { second: null }),
      // nobody should pay for a second gift and send none
      ...(id === "darling" && !second && { second: DEFAULT_SECOND }),
    });
    setPicked(id);
  };
  return { picked: selected, setPicked: pick, paid, needsPayment, blocked, duration, minimum };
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
  const mode = usePricing();
  const { type } = useForever();
  if (gift?.status === "sent") return upgradesFor(gift).length > 0 && (
    <Link href={`/my?keep=${gift.slug}`} className="flex min-h-11 items-center justify-center text-sm underline">อยากให้ลิงก์นี้อยู่นานขึ้น? เก็บต่อได้ทีหลัง</Link>
  );
  if (plan.paid) {
    return (
      <>
        <p className="sticker-sm bg-mint p-3 text-sm font-bold">✓ {unlockedWord(plan.paid)} · {plan.paid.name} · ลิงก์เปิดได้ {plan.paid.duration}</p>
        <FreeDraftNote gift={gift} />
        <PaidExtras gift={gift} busy={!!busy} />
      </>
    );
  }
  const order = packagesOf(type);
  return (
    <section className="@container space-y-2">
      <ForeverPicker unlocked={false} busy={!!busy} />
      <SecondPicker unlocked={false} busy={!!busy} />
      <h2 className="font-bold">เลือกแพ็กเกจ</h2>
      <p className="text-xs text-ink-soft">{mode === "free" ? "ช่วงนี้ส่งฟรีทุกแพ็ก ไม่ต้องโอน" : "จ่ายหนึ่งครั้ง ส่งได้หนึ่งชิ้น ราคานี้ใช้กับของขวัญชิ้นนี้เท่านั้น"} · ผู้รับเปิดดูฟรี · เริ่มนับเวลาเมื่อถึงเวลาเปิด</p>
      <div className={`grid gap-2 ${order.length > 3 ? "@[460px]:grid-cols-2" : "@[460px]:grid-cols-3"}`}>
        {order.map((id) => {
          const item = PACKAGES[id];
          const locked = id === "starter" && plan.minimum !== "starter";
          const on = id === plan.picked;
          return (
            <button key={id} type="button" aria-pressed={on} disabled={!!busy || locked}
              onClick={() => void plan.setPicked(id)}
              className={`rounded-2xl border-2 p-3 text-left transition disabled:opacity-50 ${on ? `border-ink ${item.bg} shadow-[2px_3px_0_var(--color-ink)]` : "border-ink/25 bg-white hover:border-ink"}`}>
              <span className="block font-display font-bold">{item.name} {on && "✓"}</span>
              <span className="block text-sm font-bold">
                <PackagePrice price={item.price} /> · {item.duration}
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
        <GiftCheckout key={plan.picked} plan={plan.picked} disabled={disabled} busy={busy} run={run} persist={persist} setGift={setGift} />
      )}
    </section>
  );
}
