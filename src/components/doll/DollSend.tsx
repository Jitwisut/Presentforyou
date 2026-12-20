"use client";
import Modal from "@/components/Modal";

import { PreviewMusic } from "../MediaFields";
import Link from "@/components/FeedbackLink";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import type { DollSceneHandle } from "./DollScene";
import PlanSection, { usePackage } from "../PlanSection";
import type { DollDoc } from "@/lib/doll";
import { friendDolls, type FriendDoll } from "./friends";
import { giftUrl, joinUrl, ownerContributions, type GiftRow } from "@/lib/gifts";
import { composeStory, shareOrDownload } from "@/lib/media";
import { GiftLinkField, GiftSchedule, GiftShare, useGiftSend } from "../GiftSendControls";

const DollReveal = dynamic(() => import("./DollReveal"), { ssr: false });

interface Props {
  preview: boolean;
  setPreview: (open: boolean) => void;
  doc: DollDoc;
  gift: GiftRow<DollDoc> | null;
  setGift: (g: GiftRow<DollDoc>) => void;
  persist: (groupMode?: boolean) => Promise<GiftRow<DollDoc>>;
  reset: () => void;
  scene: React.RefObject<DollSceneHandle | null>;
}

export default function DollSend({ preview, setPreview, doc, gift, setGift, persist, reset, scene }: Props) {
  const { schedule: scheduleChoice, when, busy, error, run, send } = useGiftSend(persist, setGift);
  const pkg = usePackage(gift);
  const [friends, setFriends] = useState<FriendDoll[]>([]);
  const sent = gift?.status === "sent";
  const link = sent && gift ? giftUrl(gift.slug) : null;

  const refreshFriends = useCallback(async () => {
    if (!gift?.id || !gift.group_mode) return;
    setFriends(friendDolls(await ownerContributions(gift.id)));
  }, [gift]);
  useEffect(() => {
    refreshFriends(); // eslint-disable-line react-hooks/set-state-in-effect -- async fetch
  }, [refreshFriends]);

  const saveImage = () => run("image", async () => {
    const png = await scene.current?.snapshot();
    if (!png) throw new Error("ยังถักไม่เสร็จ");
    await shareOrDownload(await composeStory(png, doc.background, doc.floating || (doc.card.to ? `ถักให้ ${doc.card.to}` : "")), "presentmellow-doll.png");
  });
  const saveVideo = () => run("video", async () => {
    const v = await scene.current?.recordSpin(4);
    if (!v) throw new Error("เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองดาวน์โหลดรูปแทน");
    await shareOrDownload(v.blob, `presentmellow-doll.${v.ext}`);
  });

  return (
    <>
      <div>
        <h2 className="font-display text-2xl font-bold">{sent ? "ส่งแล้ว!" : "พร้อมส่ง"}</h2>
        {!sent && <p className="text-sm text-ink-soft">ผู้รับจะเห็นตุ๊กตาถูกถักขึ้นมาทีละแถว แต่งตัว แล้วบีบให้มันพูดได้</p>}
      </div>

      <button className="btn btn-ghost w-full" onClick={() => setPreview(true)}>ดูแบบที่ผู้รับจะเห็น</button>

      {/* --- friends' minis */}
      {!sent && (
        <div className="sticker bg-mint p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-[#3B2F4A]" checked={!!gift?.group_mode} disabled={!!busy}
              onChange={(e) => run("group", async () => void (await persist(e.target.checked)))} />
            <span>
              <b>ชวนเพื่อนมาถักตุ๊กตาจิ๋ว</b>
              <span className="block text-sm text-ink-soft">เพื่อนแต่ละคนเลือกตุ๊กตาตัวเล็กของตัวเองพร้อมข้อความ มานั่งล้อมตุ๊กตาตัวหลัก</span>
            </span>
          </label>
          {gift?.group_mode && (
            <div className="mt-3 space-y-2">
              <GiftLinkField link={joinUrl(gift.group_token)} label="ลิงก์ชวนเพื่อน" />
              <div className="flex items-center justify-between gap-2 text-sm">
                <span>มาร่วมแล้ว <b>{friends.length}</b> คน{friends.length > 0 && `: ${friends.map((f) => f.name).join(", ")}`}</span>
                <button className="underline" onClick={refreshFriends}>รีเฟรช</button>
              </div>
            </div>
          )}
        </div>
      )}

      <PlanSection gift={gift} plan={pkg} persist={persist} setGift={setGift} run={run} busy={busy} />

      {!sent && <GiftSchedule schedule={scheduleChoice} disabled={!!busy} groupHint={gift?.group_mode ? "เพื่อนยังมาร่วมได้จนถึงเวลานั้น" : undefined} />}

      {!sent && !pkg.needsPayment && (
        <button className="btn btn-primary w-full py-3 text-lg" disabled={!!busy} onClick={send}>
          {busy === "send" ? "กำลังส่ง…" : when === "later" ? "สร้างลิงก์ตั้งเวลา" : `สร้างลิงก์ของขวัญ (${pkg.paid ? pkg.paid.name + " " : "ฟรี "}${pkg.duration})`}
        </button>
      )}

      {sent && link && gift && (
        <div className="sticker pop-in space-y-3 bg-white p-4 text-center">
          <GiftShare link={link} text="ถักตุ๊กตามาให้" lineText="ถักตุ๊กตามาให้ เปิดดูแล้วลองบีบมันนะ" />
          {gift.unlock_at && new Date(gift.unlock_at) > new Date() && <p className="text-sm">เปิดได้ตั้งแต่ <b>{new Date(gift.unlock_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</b></p>}
          {gift.expires_at && <p className="text-xs text-ink-soft">ลิงก์เปิดได้ถึง {new Date(gift.expires_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          <p className="text-xs text-ink-soft">แก้ไขได้จนกว่าผู้รับจะเปิด · ดูการตอบกลับที่ <Link href="/my" className="underline">ของขวัญของฉัน</Link></p>
          {!gift.opened_at && <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("save", async () => void (await persist()))}>{busy === "save" ? "กำลังบันทึก…" : "บันทึกการแก้ไขล่าสุด"}</button>}
          <button className="min-h-11 text-sm underline" disabled={!!busy} onClick={reset}>ถักตัวใหม่</button>
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-bold">บันทึกเก็บไว้ / ลง IG Story</h3>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveImage}>{busy === "image" ? "กำลังบันทึก…" : "ดาวน์โหลดรูป"}</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={saveVideo}>{busy === "video" ? "กำลังอัด 4 วิ…" : "วิดีโอหมุนรอบตัว"}</button>
        </div>
      </section>

      {error && <p className="sticker-sm bg-pink p-3 text-sm">{error}</p>}
      <div className="sticker-sm bg-butter p-3 text-sm"><b>แพ็กเกจขยายอายุลิงก์สำหรับโหมดนี้</b> — เร็ว ๆ นี้</div>

      {preview && (
        <Modal title="ตัวอย่างตุ๊กตา" close={() => setPreview(false)}><div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-ink bg-white px-4 py-2">
            <div>
              <p className="text-sm font-bold">ตัวอย่างที่ผู้รับจะเห็น</p>
              <p className="text-xs text-ink-soft">เห็นแค่คุณ ยังไม่ได้ส่ง</p>
            </div>
            <button className="btn btn-primary" onClick={() => setPreview(false)}>✕ กลับไปแต่งต่อ</button>
          </div>
          <PreviewMusic id={doc.media.music} />
          <DollReveal doc={doc} senderName={doc.card.from || null} friends={friends} preview />
        </div></Modal>
      )}
    </>
  );
}
