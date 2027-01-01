"use client";
import { confirmAction } from "@/components/ConfirmModal";

import Link from "@/components/FeedbackLink";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { DOLL_PLANS, isDollPlan } from "@/lib/dollPlans";
import { ASK_PLANS } from "@/lib/askPlans";
import { deleteWarning, movesUp, paidPackage, unlockedWord } from "@/lib/packages";
import { latestOrder, orderEnds, orderName, SignedOutError } from "@/lib/orders";
import Header from "@/components/Header";
import { currentUserId, supabase } from "@/lib/supabase";
import { useAccount } from "@/lib/account";
import { colors as fireworkColors } from "@/lib/countdown";
import { choice } from "@/lib/ornaments";
import InstallCard, { InstalledNote } from "@/components/InstallCard";
import NotificationSettings from "./NotificationSettings";
import { useRouter } from "next/navigation";
import { copyGift, giftStatus, giftUrl, joinUrl, type GiftRow } from "@/lib/gifts";
import { formatThaiDate } from "@/lib/media";
import { FLOWER_BY_KIND, flowerCount, type FlowerKind } from "@/lib/bouquet";
import { ANIMAL_BY_ID, normalizeDoll, normalizeFriend, type DollDoc } from "@/lib/doll";
import { normalizeAsk, type AskDoc } from "@/lib/ask";
import { GiftLinkField } from "@/components/GiftSendControls";
import KeepGift from "@/components/KeepGift";
import FreeDraftNote from "@/components/FreeDraftNote";
import ReviewBox, { loadOwnReviews, type OwnReview } from "@/components/reviews/ReviewBox";
import OrderStatus from "@/components/OrderStatus";
import AskResult, { oneAnswer, type AnswerRow } from "@/components/ask/AskResult";

interface Reply { id: string; emoji: string | null; message: string | null; seen: boolean; created_at: string }
interface Row extends GiftRow {
  replies: Reply[];
  contributions: { name: string; message: string; flower: { kind: FlowerKind; color: string } }[];
  answers: AnswerRow | AnswerRow[] | null;
}

const TYPE_TH: Record<string, string> = { countdown: "นับถอยหลัง", grow: "ต้นไม้ที่โตทุกวัน", jar: "ขวดโหลเปิดเมื่อ…", card: "การ์ดอวยพร", snowglobe: "ลูกแก้วหิมะ 3D", christmas: "ต้นคริสต์มาส", photobooth: "แถบรูป", cake: "เค้ก", crochet: "ตุ๊กตาถัก", ask: "หนังสือบอกรัก", bouquet: "ช่อดอกไม้" };
const EDIT_PATH: Record<string, string> = { countdown: "countdown", grow: "grow", jar: "jar", card: "card", snowglobe: "snowglobe", christmas: "christmas", photobooth: "photobooth", cake: "cake", crochet: "crochet", ask: "ask", bouquet: "bouquet" };

/** What to ask before a delete. A payment that is done, or may be on its way, is named first. */
async function deleteQuestion(g: Row) {
  const paid = deleteWarning(g);
  if (paid) return paid;
  const plain = "ลบของขวัญชิ้นนี้? ลิงก์จะใช้ไม่ได้ทันทีและกู้คืนไม่ได้ รูปและเสียงจะถูกลบตามในรอบประจำวัน";
  if (!movesUp(g).length) return plain; // nothing can be waiting for a slip
  try {
    const order = await latestOrder(g.id);
    if (!order || order.paid_at || orderEnds(order) <= Date.now()) return plain;
    return `มี QR ของ ${orderName(order.plan)} ${order.baht} บาทที่ยังไม่ยืนยัน ถ้าโอนไปแล้ว อย่าเพิ่งลบ เพราะลบแล้วจะแนบสลิปไม่ได้ และรูปกับเสียงจะถูกลบตามไปด้วย ยังอยากลบไหม?`;
  } catch (e) {
    if (e instanceof SignedOutError) return plain; // the delete itself will be refused
    return "ตรวจรายการชำระเงินไม่ได้ ถ้าเคยโอนเงินให้ชิ้นนี้ อย่าเพิ่งลบ เพราะรูปกับเสียงจะถูกลบตามไปด้วย ยังอยากลบไหม?";
  }
}

/** The host waits like everybody else: names now, the wishes after the time. */
function CountdownWishes({ gift }: { gift: Row }) {
  const [now] = useState(() => Date.now());
  const open = !!gift.unlock_at && Date.parse(gift.unlock_at) <= now;
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-bold">พลุจากเพื่อน ({gift.contributions.length})</summary>
      {!open && <p className="mt-2 text-ink-soft">อ่านคำอวยพรได้หลังถึงเวลา</p>}
      <ul className="mt-2 space-y-1">
        {gift.contributions.map((c, i) => (
          <li key={i}>
            <span className="mr-1 inline-block h-3 w-3 rounded-full border border-ink" style={{ background: fireworkColors[choice(c.flower?.color, fireworkColors.length)].main }} />
            <b>{c.name}</b>{open && c.message ? ` · ${c.message}` : ""}
          </li>
        ))}
      </ul>
    </details>
  );
}

const noStore = () => () => {};
/** A recipient who wants to keep a gift sends the maker here: /my?keep=<slug> opens that gift's upgrade. */
const inLine = () => /\bLine\//i.test(navigator.userAgent);
const askedToKeep = () => new URLSearchParams(location.search).get("keep") ?? "";

export default function MyGifts() {
  const router = useRouter();
  const keep = useSyncExternalStore(noStore, askedToKeep, () => "");
  const line = useSyncExternalStore(noStore, inLine, () => false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [reviews, setReviews] = useState<OwnReview[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [seenError, setSeenError] = useState<string | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeFailed, setRemoveFailed] = useState<string | null>(null);
  const [copying, setCopying] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState<{ id: string; text: string } | null>(null);
  const account = useAccount();

  const load = useCallback(async () => {
    setLoadFailed(false);
    if (!(await currentUserId())) return setRows([]);
    const { data, error } = await supabase()
      .from("gifts")
      .select("*, replies(id,emoji,message,seen,created_at), contributions(name,message,flower), answers(no_attempts,think_ms,quiz,clip_path,seen,answered_at)")
      .order("created_at", { ascending: false });
    if (error) return setLoadFailed(true);
    setRows((data as Row[]) ?? []);
    // on its own, so the gifts still show when reviews cannot be read
    setReviews(await loadOwnReviews().catch(() => null));
  }, []);

  useEffect(() => {
    // async fetch from Supabase; state is set after the network round-trip
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const found = !!keep && !!rows?.some((g) => g.slug === keep);
  useEffect(() => {
    if (found) document.getElementById("keep")?.scrollIntoView({ block: "center" });
  }, [found]);

  const markRead = async (gift: Row) => {
    const ids = gift.replies.filter(r => !r.seen).map(r => r.id);
    const answer = oneAnswer(gift.answers);
    if (!ids.length && (!answer || answer.seen)) return;
    setSeenError(null);
    try {
      const sb = supabase();
      if (ids.length) await sb.from("replies").update({ seen: true }).in("id", ids).throwOnError();
      if (answer && !answer.seen) await sb.from("answers").update({ seen: true }).eq("gift_id", gift.id).throwOnError();
      setRows(rows => rows?.map(row => row.id !== gift.id ? row : {
        ...row, replies: row.replies.map(reply => ({ ...reply, seen: true })),
        answers: oneAnswer(row.answers) ? { ...oneAnswer(row.answers)!, seen: true } : null,
      }) ?? null);
      window.dispatchEvent(new Event("gift-seen"));
    } catch { setSeenError(gift.id); }
  };

  const copy = async (g: Row) => {
    if (!await confirmAction("ทำสำเนาเป็นร่างใหม่เพื่อส่งให้อีกคน? แก้ชื่อกับข้อความได้ก่อนส่ง ชิ้นใหม่ต้องเลือกแพ็กใหม่ เพราะแพ็กใช้ได้ชิ้นเดียว")) return;
    setCopying(g.id);
    setCopyFailed(null);
    try {
      const id = await copyGift(g);
      router.push(`/${EDIT_PATH[g.type] ?? "bouquet"}?edit=${id}`);
    } catch (e) {
      setCopyFailed({ id: g.id, text: /[ก-๙]/.test((e as Error)?.message ?? "") ? (e as Error).message : "" });
      setCopying(null);
    }
  };

  const remove = async (g: Row) => {
    const { id } = g;
    setChecking(id);
    const question = await deleteQuestion(g);
    setChecking(null);
    if (!await confirmAction(question)) return;
    setRemoving(id);
    setRemoveFailed(null);
    try {
      const { error } = await supabase().from("gifts").delete().eq("id", id).select("id").single();
      if (error) throw error;
      setRows((r) => r?.filter((x) => x.id !== id) ?? null);
    } catch {
      setRemoveFailed(id);
    } finally {
      setRemoving(null);
    }
  };

  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 pb-20 pt-6 sm:pt-8">
        <h1 className="font-display text-3xl font-bold">ของขวัญของฉัน</h1>
        <p className="mb-3 text-sm text-ink-soft">
          ดูว่าใครเปิดแล้ว ใครตอบกลับมา ·{" "}
          {account && !account.guest ? `บัญชีของ ${account.username}` : "ตอนนี้ข้อมูลผูกกับเบราว์เซอร์นี้เท่านั้น"}
        </p>
        {account?.guest && (
          <div className="sticker mb-6 flex flex-wrap items-center justify-between gap-3 bg-butter p-4 text-sm">
            <p className="min-w-0 flex-1">เข้าสู่ระบบเพื่อเก็บของขวัญไว้ดูข้ามเครื่อง และไม่หายถ้าล้างเบราว์เซอร์</p>
            <Link href="/login?next=/my" className="btn btn-primary px-4 py-2">เข้าสู่ระบบ / สมัคร</Link>
          </div>
        )}
        <InstalledNote />
        <InstallCard className="mb-6" />
        <NotificationSettings />

        {loadFailed && <p role="alert" className="alert-error">โหลดของขวัญไม่สำเร็จ <button className="chip" onClick={() => void load()}>ลองอีกครั้ง</button></p>}
        {!loadFailed && rows === null && <p className="text-ink-soft">กำลังโหลด…</p>}
        {keep && rows && !found && (
          <div role="status" className="sticker mb-6 bg-butter p-4 text-sm">
            <p><b>ไม่พบของขวัญที่ผู้รับอยากเก็บไว้</b> ลองเปิดลิงก์นี้ในเบราว์เซอร์ที่ใช้ทำของขวัญ หรือเข้าสู่ระบบด้วยบัญชีที่ใช้ทำ</p>
            <div className="mt-2 flex flex-wrap gap-x-4">
              {/* LINE opens links in its own browser, which does not know a guest who made the gift in Safari or Chrome */}
              {line && <a href={`/my?keep=${encodeURIComponent(keep)}&openExternalBrowser=1`} className="btn btn-primary px-4 py-2">เปิดในเบราว์เซอร์ของเครื่อง</a>}
              <Link href={`/login?next=${encodeURIComponent(`/my?keep=${keep}`)}`} className="inline-flex min-h-11 items-center underline">เข้าสู่ระบบ</Link>
            </div>
          </div>
        )}
        {rows?.length === 0 && (
          <div className="sticker bg-white p-8 text-center">
            <p>ยังไม่มีของขวัญเลย</p>
            <Link href="/#products" className="btn btn-primary mt-4">เลือกของขวัญ</Link>
            {!account && <Link href="/login?next=/my" className="mt-3 block py-3 underline">เคยทำไว้แล้ว? เข้าสู่ระบบ</Link>}
          </div>
        )}

        <ul className="space-y-4">
          {rows?.map((g) => {
            const st = giftStatus(g);
            const n = flowerCount(g.payload?.stems ?? []);
            const ans = oneAnswer(g.answers);
            const newCount = g.replies.filter((r) => !r.seen).length + (ans && !ans.seen ? 1 : 0);
            return (
              <li key={g.id} id={g.slug === keep ? "keep" : undefined} className="sticker bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      {TYPE_TH[g.type] ?? "ของขวัญ"}{g.package && g.package !== "starter" && ` · ${paidPackage(g)!.name}`}{isDollPlan(g.doll_plan) && ` · ${DOLL_PLANS[g.doll_plan].name}`}{g.ask_plan && g.ask_plan !== "free" && ` · ${ASK_PLANS[g.ask_plan].name}`}{g.recipient_name ? ` ถึง ${g.recipient_name}` : ""}
                      {newCount > 0 && <span className="ml-2 rounded-full bg-pink-deep px-2 text-xs text-ink">ใหม่ {newCount}</span>}
                    </h2>
                    <p className="text-xs text-ink-soft">
                      {g.type === "countdown" ? `${(g.payload as unknown as { title?: string }).title ?? ""} · พลุ ${g.contributions.length + 1} ดอก` : g.type === "grow" ? (g.tier !== "free" ? `${unlockedWord(paidPackage(g))} · ${paidPackage(g)?.duration ?? ""} · รดน้ำที่ลิงก์ของขวัญ` : "รอเลือกแพ็กเกจ") : g.type === "jar" ? `จดหมาย ${(g.payload as unknown as { letters?: unknown[] }).letters?.length ?? 0} ใบในขวด` : g.type === "card" ? (g.contributions.length ? `เพื่อนเซ็นแล้ว ${g.contributions.length} คน` : "การ์ด 3 หน้า") : g.type === "snowglobe" ? (g.tier !== "free" ? `${unlockedWord(paidPackage(g))} · ${paidPackage(g)?.duration ?? ""}` : "รอเลือกแพ็กเกจ") : g.type === "christmas" ? "คำอวยพร 6 ชิ้น" : g.type === "ask"
                        ? `${normalizeAsk(g.payload as unknown as AskDoc).pages.length} หน้า · “${normalizeAsk(g.payload as unknown as AskDoc).question.text || "คำถาม"}”`
                        : g.type === "photobooth"
                        ? `${(g.payload as unknown as { slots?: { photo: string | null }[] }).slots?.filter((s) => s.photo).length ?? 0} รูป${g.contributions.length ? ` + เพื่อน ${g.contributions.length} รูป` : ""}`
                        : g.type === "cake"
                          ? `เค้ก ${(g.payload as unknown as { tiers?: number }).tiers ?? 1} ชั้น${g.contributions.length ? ` + เทียนจากเพื่อน ${g.contributions.length} เล่ม` : ""}`
                          : g.type === "crochet"
                            ? `${ANIMAL_BY_ID[normalizeDoll(g.payload as unknown as DollDoc).animal].th}ถัก${g.contributions.length ? ` + ตุ๊กตาจิ๋วจากเพื่อน ${g.contributions.length} ตัว` : ""}`
                            : `${n} ก้าน${g.contributions.length ? ` + เพื่อน ${g.contributions.length} ดอก` : ""}`}{" "}
                      · สร้างเมื่อ {formatThaiDate(g.created_at)}
                    </p>
                  </div>
                  <span className={`rounded-full border-2 border-ink px-3 py-0.5 text-xs font-bold ${st.tone}`}>{st.label}</span>
                </div>

                <div className="mt-2 space-y-0.5 text-xs text-ink-soft">
                  {g.unlock_at && g.status === "sent" && <p>เปิดได้ตั้งแต่ {formatThaiDate(g.unlock_at)}</p>}
                  {g.opened_at && <p>✓ ผู้รับเปิดเมื่อ {formatThaiDate(g.opened_at)}</p>}
                  {g.expires_at && <p>ลิงก์หมดอายุ {formatThaiDate(g.expires_at)}</p>}
                </div>

                <KeepGift gift={g} startOpen={g.slug === keep}
                  onChange={(row) => setRows((rs) => rs?.map((x) => (x.id === g.id ? { ...x, ...row, replies: x.replies, contributions: x.contributions, answers: x.answers } : x)) ?? null)} />
                {(ans || g.replies.length > 0) && <details className="mt-3" onToggle={event => {
                  if (event.currentTarget.open) void markRead(g);
                }}>
                <summary className="cursor-pointer font-bold">อ่านคำตอบและข้อความ ({g.replies.length + Number(!!ans)})</summary>
                {seenError === g.id && <p role="alert" className="alert-error">บันทึกสถานะอ่านไม่ได้ <button className="chip" onClick={() => void markRead(g)}>ลองอีกครั้ง</button></p>}
                {g.type === "ask" && g.status === "sent" && (
                  <AskResult giftId={g.id} plan={g.ask_plan} payload={g.payload} answer={ans} expiresAt={g.expires_at}
                    onClipGone={() => setRows((rs) => rs?.map((x) => (x.id === g.id && ans ? { ...x, answers: { ...ans, clip_path: null } } : x)) ?? null)} />
                )}

                {g.replies.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-2xl bg-pink/50 p-3">
                    <p className="text-sm font-bold">ผู้รับตอบกลับ</p>
                    {g.replies
                      .slice()
                      .sort((a, b) => a.created_at.localeCompare(b.created_at))
                      .map((r) => (
                        <p key={r.id} className="text-sm">
                          {r.emoji && <span className="mr-1 text-xl">{r.emoji}</span>}
                          {r.message}
                          <span className="ml-2 text-xs text-ink-soft">{formatThaiDate(r.created_at)}</span>
                        </p>
                      ))}
                  </div>
                )}

                </details>}
                {g.type === "countdown" && g.contributions.length > 0 && <CountdownWishes gift={g} />}
                {g.type !== "countdown" && g.contributions.length > 0 && (
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer font-bold">{g.type === "photobooth" ? "รูปจากเพื่อน" : g.type === "cake" ? "เทียนจากเพื่อน" : g.type === "crochet" ? "ตุ๊กตาจิ๋วจากเพื่อน" : "ดอกไม้จากเพื่อน"} ({g.contributions.length})</summary>
                    <ul className="mt-2 space-y-1">
                      {g.contributions.map((c, i) => (
                        <li key={i}>
                          <span className="mr-1 inline-block h-3 w-3 rounded-full border border-ink" style={{ background: c.flower?.color }} />
                          <b>{c.name}</b> · {g.type === "photobooth" ? `ช่อง ${Number((c.flower as unknown as { slot: number }).slot) + 1}` : g.type === "cake" ? "เทียน 1 เล่ม" : g.type === "crochet" ? `${ANIMAL_BY_ID[normalizeFriend(c.flower)?.animal ?? "bear"].th}จิ๋ว` : FLOWER_BY_KIND[c.flower?.kind]?.th} {c.message && `— ${c.message}`}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                {g.status === "sent" && reviews && (
                  <ReviewBox giftId={g.id} review={reviews.find(r => r.gift_id === g.id)}
                    onChange={next => setReviews(all => [...(all ?? []).filter(r => r.gift_id !== g.id), ...(next ? [next] : [])])} />
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {g.status === "sent" && <div className="w-full">{g.type === "countdown" ? <GiftLinkField label="ลิงก์ชวนเพื่อน" link={joinUrl(g.group_token)} /> : <GiftLinkField label="ลิงก์สำหรับผู้รับ" link={giftUrl(g.slug)} />}</div>}
                  {g.status === "sent" && <Link className="chip text-sm" href={`/g/${g.slug}`}>{g.type === "countdown" ? "เข้าห้อง" : "ดูแบบผู้รับ"}</Link>}
                  {!g.opened_at && <Link className={g.status === "draft" ? "btn btn-primary px-4 py-2 text-sm" : "chip text-sm"} href={`/${EDIT_PATH[g.type] ?? "bouquet"}?edit=${g.id}`}>{g.status === "draft" ? "ทำต่อ" : "แก้ไข"}</Link>}
                  <button className="chip text-sm" disabled={!!copying || !!removing || !!checking} aria-busy={copying === g.id} onClick={() => void copy(g)}>
                    {copying === g.id ? "กำลังทำสำเนา…" : "ทำสำเนา"}
                  </button>
                  <button className="chip btn-danger text-sm" disabled={!!copying || !!removing || !!checking} aria-busy={removing === g.id || checking === g.id} onClick={() => void remove(g)}>
                    {removing === g.id ? "กำลังลบ…" : checking === g.id ? "กำลังตรวจ…" : "ลบของขวัญ"}
                  </button>
                  {copyFailed?.id === g.id && <p role="alert" className="alert-error w-full text-sm">{copyFailed.text || "ทำสำเนาไม่สำเร็จ ลองอีกครั้ง"}</p>}
                  {removeFailed === g.id && <p role="alert" className="alert-error w-full text-sm">ลบไม่สำเร็จ กรุณาโหลดหน้าใหม่เพื่อตรวจสอบ</p>}
                </div>
                {g.status === "draft" && <div className="mt-3"><FreeDraftNote gift={g} /></div>}
                {g.status === "draft" && <OrderStatus giftId={g.id} />}
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
