"use client";
import Modal from "@/components/Modal";

import { useEffect, useRef, useState } from "react";
import CakeScene, { type CakeSceneHandle } from "./CakeScene";
import type { CakeDoc, CandleGift } from "@/lib/cake";
import { shareOrDownload } from "@/lib/media";

/** "Photo with the cake": front camera behind, the 3D cake (transparent canvas) in front. */
export default function CakeSelfie({ doc, friends, lit, onClose }: {
  doc: CakeDoc; friends: { name: string; flower: CandleGift }[]; lit: Set<string>; onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const scene = useRef<CakeSceneHandle | null>(null);
  const [cam, setCam] = useState<"asking" | "on" | "off">("asking");
  const [still, setStill] = useState<HTMLImageElement | null>(null);
  const [shot, setShot] = useState<{ url: string; blob: Blob } | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      .then((s) => {
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
        setCam("on");
      })
      .catch(() => setCam("off"));
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  const capture = async () => {
    const W = 1080, H = 1440;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = doc.background;
    ctx.fillRect(0, 0, W, H);
    const v = video.current;
    const src: CanvasImageSource | null = cam === "on" && v && v.videoWidth ? v : still;
    if (src) {
      const sw = src instanceof HTMLVideoElement ? src.videoWidth : (src as HTMLImageElement).naturalWidth;
      const sh = src instanceof HTMLVideoElement ? src.videoHeight : (src as HTMLImageElement).naturalHeight;
      const sc = Math.max(W / sw, H / sh);
      ctx.save();
      if (src instanceof HTMLVideoElement) {
        // mirror like the preview
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(src, (W - sw * sc) / 2, (H - sh * sc) / 2, sw * sc, sh * sc);
      ctx.restore();
    }
    const png = await scene.current?.snapshot();
    if (png) {
      const img = await createImageBitmap(png);
      const w = W * 0.78, h = (img.height / img.width) * w;
      ctx.drawImage(img, (W - w) / 2, H - h - 40, w, h);
    }
    ctx.font = "600 34px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.textAlign = "right";
    ctx.fillText("presentmellow", W - 36, H - 30);
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.92));
    if (blob) setShot({ url: URL.createObjectURL(blob), blob });
  };

  const pickPhoto = (f: File | undefined) => {
    if (!f) return;
    const img = new Image();
    img.onload = () => setStill(img);
    img.src = URL.createObjectURL(f);
  };

  return (
    <Modal title="ถ่ายรูปเค้ก" close={onClose}><div className="fixed inset-0 z-50 flex flex-col bg-ink">
      <div className="flex items-center justify-between px-4 py-2 text-white">
        <b>ถ่ายรูปกับเค้ก</b>
        <button className="btn btn-ghost bg-white text-ink" onClick={onClose}>✕ ปิด</button>
      </div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-md flex-1 overflow-hidden rounded-2xl" style={{ background: doc.background }}>
        {cam === "on" && <video ref={video} playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />}
        {cam !== "on" && still && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={still.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {cam === "off" && !still && (
          <label className="has-focus-visible:outline-2 has-focus-visible:outline-offset-2 absolute inset-x-6 top-6 z-10 cursor-pointer rounded-2xl border-2 border-ink bg-white p-4 text-center text-sm">
            เปิดกล้องไม่ได้ — <u>เลือกรูปตัวเองแทน</u>
            <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
          </label>
        )}
        <div className="absolute inset-x-0 bottom-0 h-[62%]">
          <CakeScene handle={scene} doc={doc} friends={friends} lit={lit} transparent className="h-full w-full" />
        </div>
        {flash && <div className="absolute inset-0 bg-white" />}
        {shot && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.url} alt="รูปกับเค้ก" className="absolute inset-0 z-20 h-full w-full object-cover" />
        )}
      </div>
      <div className="flex justify-center gap-2 p-4">
        {shot ? (
          <>
            <button className="btn btn-ghost bg-white text-ink" onClick={() => setShot(null)}>ถ่ายใหม่</button>
            <button className="btn btn-primary" onClick={() => shareOrDownload(shot.blob, "photo-with-cake.jpg")}>บันทึก / แชร์</button>
          </>
        ) : (
          <button className="h-16 w-16 rounded-full border-4 border-white bg-pink" aria-label="ถ่าย" onClick={capture} />
        )}
      </div>
      <p className="pb-3 text-center text-xs text-white/70">ลากเค้กเพื่อหมุนหามุมสวย ๆ</p>
    </div></Modal>
  );
}
