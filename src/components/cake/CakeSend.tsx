"use client";
import { confirmAction } from "@/components/ConfirmModal";
import Modal from "@/components/Modal";

import { PreviewMusic } from "../MediaFields";
import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CakeSceneHandle } from "./CakeScene";
import { Scene as CakeScene } from "./LazyScene";
import { storySky } from "@/lib/skies";
import { showcaseDesign, type CakeDoc, type CandleGift } from "@/lib/cake";
import { giftUrl, joinUrl, ownerContributions, type GiftRow } from "@/lib/gifts";
import { supabase, uploadMediaPath } from "@/lib/supabase";
import { composeStory, shareOrDownload } from "@/lib/media";
import PlanSection, { usePackage } from "../PlanSection";
import { GiftLinkField, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";

const CakeReveal = dynamic(() => import("./CakeReveal"), { ssr: false });

interface Props {
  doc: CakeDoc;
  gift: GiftRow<CakeDoc> | null;
  setGift: (g: GiftRow<CakeDoc>) => void;
  persist: (groupMode?: boolean) => Promise<GiftRow<CakeDoc>>;
  reset: () => void;
  scene: React.RefObject<CakeSceneHandle | null>;
}

type Friend = { name: string; message?: string; flower: CandleGift };

export default function CakeSend({ doc, gift, setGift, persist, reset, scene }: Props) {
  const { schedule: scheduleChoice, when, busy, error, run, send } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift);
  const [preview, setPreview] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const sent = gift?.status === "sent";
  const link = sent && gift ? giftUrl(gift.slug) : null;

  const refreshFriends = useCallback(async () => {
    if (!gift?.id || !gift.group_mode) return;
    const list = await ownerContributions(gift.id);
    setFriends(list.filter((c) => (c.flower as unknown as CandleGift)?.kind === "candle") as unknown as Friend[]);
  }, [gift]);
  useEffect(() => {
    refreshFriends(); // eslint-disable-line react-hooks/set-state-in-effect -- async fetch
  }, [refreshFriends]);

  const saveImage = () => run("image", async () => {
    const png = await scene.current?.snapshot();
    if (!png) throw new Error("ยังโหลดเค้กไม่เสร็จ");
    await shareOrDownload(await composeStory(png, doc.background, doc.floating || (doc.card.to ? `สุขสันต์วันเกิด ${doc.card.to}` : ""), storySky(doc)), "presentmellow-cake.png");
  });
  const saveVideo = () => run("video", async () => {
    const v = await scene.current?.recordSpin(4);
    if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองดาวน์โหลดรูปแทน");
    await shareOrDownload(v.blob, `presentmellow-cake.${v.ext}`);
  });

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">{sent ? "ส่งแล้ว!" : "พร้อมส่ง"}</h2>
        {!sent && <p className="text-sm text-ink-soft">ผู้รับจะแกะกล่อง อธิษฐาน เป่าเทียน แล้วตัดเค้กดูไส้ข้างใน</p>}
      </div>

      <button className="btn btn-ghost w-full" onClick={() => setPreview(true)}>ดูแบบที่ผู้รับจะเห็น</button>

      {/* --- friends' candles */}
      {!sent && (
        <div className="sticker bg-mint p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="shrink-0 mt-1 h-5 w-5 accent-[#3B2F4A]" checked={!!gift?.group_mode} disabled={!!busy}
              onChange={(e) => run("group", async () => void (await persist(e.target.checked)))} />
            <span>
              <b>ชวนเพื่อนมาปักเทียน</b>
              <span className="block text-sm text-ink-soft">เพื่อนแต่ละคนปักเทียน 1 เล่มพร้อมคำอวยพร ผู้รับเป่าเทียนแล้วจะได้อ่านคำอวยพรจากทุกคน</span>
            </span>
          </label>
          {gift?.group_mode && (
            <div className="mt-3 space-y-2">
              <GiftLinkField link={joinUrl(gift.group_token)} label="ลิงก์ชวนเพื่อน" />
              <div className="flex items-center justify-between gap-2 text-sm">
                <span>ปักเทียนแล้ว <b>{friends.length}</b> คน{friends.length > 0 && `: ${friends.map((f) => f.name).join(", ")}`}</span>
                <button className="underline" onClick={refreshFriends}>รีเฟรช</button>
              </div>
            </div>
          )}
        </div>
      )}

      <PlanSection gift={gift} plan={pkg} persist={persist} setGift={setGift} run={run} busy={busy} />

      {!sent && <GiftSchedule schedule={scheduleChoice} disabled={!!busy} groupHint={gift?.group_mode ? "เพื่อนยังปักเทียนได้จนถึงเวลานั้น" : undefined} />}

      {!sent && !pkg.needsPayment && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!!busy} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : `สร้างลิงก์ของขวัญ (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
        </button>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          <GiftShare link={link} text="มีเค้กมาส่ง" lineText="มีเค้กมาส่ง อธิษฐานแล้วเป่าเทียนนะ" />
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })} · เทียนจะค่อย ๆ มอดตามเวลาที่เหลือ</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูการตอบกลับที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={reset}>แต่งเค้กใหม่</button>
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-bold">บันทึกเก็บไว้ / ลง IG Story</h3>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveImage}>{busy === "image" ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveVideo}>{busy === "video" ? "กำลังอัด 4 วิ…" : "วิดีโอเค้กหมุน"}</button>
        </div>
      </section>

      <Showcase doc={doc} gift={gift} persist={persist} />

      {error && <p role="alert" className="alert-error text-sm">{error}</p>}

      {preview && (
        <Modal title="ตัวอย่างเค้ก" close={() => setPreview(false)}><div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-ink bg-white px-4 py-2">
            <div>
              <p className="text-sm font-bold">ตัวอย่างที่ผู้รับจะเห็น</p>
              <p className="text-xs text-ink-soft">เห็นแค่คุณ ยังไม่ได้ส่ง</p>
            </div>
            <button className="btn btn-primary" onClick={() => setPreview(false)}>✕ กลับไปแต่งต่อ</button>
          </div>
          <PreviewMusic id={doc.media.music} />
          <CakeReveal doc={doc} senderName={doc.card.from || null} friends={friends} preview />
        </div></Modal>
      )}
    </>
  );
}

/* ================================================================ public showcase */
function Showcase({ doc, gift, persist }: { doc: CakeDoc; gift: GiftRow<CakeDoc> | null; persist: () => Promise<GiftRow<CakeDoc>> }) {
  const [entry, setEntry] = useState<{ id: string; title: string; likes: number; hidden: boolean } | null>(null);
  const [title, setTitle] = useState("");
  const [shoot, setShoot] = useState(false);
  const [busy, setBusy] = useState<"publish" | "remove" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const shot = useRef<CakeSceneHandle | null>(null);

  useEffect(() => {
    if (!gift?.id) return;
    supabase().from("cake_showcase").select("id,title,likes,hidden").eq("gift_id", gift.id).maybeSingle()
      .then(({ data }) => {
        setEntry(data as typeof entry);
        if (data) setTitle((data as { title: string }).title);
      });
  }, [gift?.id]);

  const publish = async () => {
    setBusy("publish");
    setErr(null);
    try {
      const row = await persist();
      setShoot(true);
      // give the hidden scene a moment to render the cleaned design
      await new Promise((r) => setTimeout(r, 1400));
      const png = await shot.current?.snapshot();
      setShoot(false);
      if (!png) throw new Error("ถ่ายรูปเค้กไม่สำเร็จ");
      const { path } = await uploadMediaPath(png, "png");
      const { data, error } = await supabase().rpc("showcase_publish", { p_gift: row.id, p_title: title.trim(), p_thumb: path });
      if (error) throw error;
      setEntry({ id: data as string, title: title.trim(), likes: entry?.likes ?? 0, hidden: entry?.hidden ?? false });
    } catch (e) {
      setErr("โชว์ไม่สำเร็จ" + (e instanceof Error ? ` (${e.message})` : ""));
      setShoot(false);
    } finally {
      setBusy(null);
    }
  };
  const remove = async () => {
    if (!gift?.id || !await confirmAction("เอาเค้กออกจากตู้โชว์?")) return;
    setBusy("remove");
    setErr(null);
    try {
      const { error } = await supabase().rpc("showcase_unpublish", { p_gift: gift.id });
      if (error) throw error;
      setEntry(null);
    } catch {
      setErr("เอาเค้กออกไม่สำเร็จ ลองอีกครั้งนะ");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="sticker space-y-3 bg-lilac p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">ตู้โชว์เค้ก</h3>
        <Link href="/cake/showcase" className="-mr-2 inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-sm underline" target="_blank">ดูตู้</Link>
      </div>
      <p className="text-xs">จะโชว์แค่<b>หน้าตาเค้ก</b> — ไม่มีตัวหนังสือบนเค้ก ป้ายคุกกี้ รูป การ์ด เพลง หรือชื่อใคร คนอื่นกดหัวใจให้ได้ และเอาออกได้ทุกเมื่อ</p>
      {entry ? (
        <>
          <p className="text-sm">อยู่ในตู้แล้วชื่อ <b>{entry.title}</b> · ♥ {entry.likes}{entry.hidden && " · ถูกซ่อนเพราะมีคนรายงาน"}</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-ghost" aria-busy={busy === "publish"} disabled={!!busy || !title.trim()} onClick={publish}>{busy === "publish" ? "กำลังบันทึก…" : "อัปเดตในตู้"}</button>
            <button className="btn btn-ghost" aria-busy={busy === "remove"} disabled={!!busy} onClick={remove}>{busy === "remove" ? "กำลังเอาออก…" : "เอาออก"}</button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <input className="field" maxLength={40} aria-label="ชื่อเค้กสำหรับตู้โชว์" placeholder="ตั้งชื่อเค้ก เช่น เค้กสตรอว์เบอร์รีฟ้า" value={title} onChange={(e) => setTitle(e.target.value)} />
          <button className="btn btn-primary shrink-0" aria-busy={busy === "publish"} disabled={!!busy || !title.trim()} onClick={publish}>{busy === "publish" ? "กำลังบันทึก…" : "โชว์"}</button>
        </div>
      )}
      {err && <p role="alert" className="alert-error text-sm">{err}</p>}
      {shoot && (
        <div aria-hidden className="pointer-events-none fixed -left-[2000px] top-0 h-[480px] w-[480px]">
          <CakeScene handle={shot} doc={showcaseDesign(doc)} className="h-full w-full" />
        </div>
      )}
    </section>
  );
}
