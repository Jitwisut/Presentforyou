"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { currentUserId, supabase } from "@/lib/supabase";
import { giftStatus, giftUrl, type GiftRow } from "@/lib/gifts";
import { formatThaiDate } from "@/lib/media";
import { FLOWER_BY_KIND, type FlowerKind } from "@/lib/bouquet";
import { ANIMAL_BY_ID, normalizeDoll, normalizeFriend, type DollDoc } from "@/lib/doll";

interface Reply { id: string; emoji: string | null; message: string | null; seen: boolean; created_at: string }
interface Row extends GiftRow {
  replies: Reply[];
  contributions: { name: string; message: string; flower: { kind: FlowerKind; color: string } }[];
}

export default function MyGifts() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!(await currentUserId())) return setRows([]);
    const { data } = await supabase()
      .from("gifts")
      .select("*, replies(id,emoji,message,seen,created_at), contributions(name,message,flower)")
      .order("created_at", { ascending: false });
    setRows((data as Row[]) ?? []);
    // mark replies as seen once they've been shown
    const unseen = (data as Row[] | null)?.flatMap((g) => g.replies.filter((r) => !r.seen).map((r) => r.id)) ?? [];
    if (unseen.length) await supabase().from("replies").update({ seen: true }).in("id", unseen);
  }, []);

  useEffect(() => {
    // async fetch from Supabase; state is set after the network round-trip
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const remove = async (id: string) => {
    if (!confirm("ลบของขวัญชิ้นนี้? ลิงก์จะใช้ไม่ได้อีก และกู้คืนไม่ได้")) return;
    await supabase().from("gifts").delete().eq("id", id);
    setRows((r) => r?.filter((x) => x.id !== id) ?? null);
  };

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 pb-20">
        <h1 className="font-display text-3xl font-bold">ของขวัญของฉัน</h1>
        <p className="mb-6 text-sm text-ink-soft">ดูว่าใครเปิดแล้ว ใครตอบกลับมา · ข้อมูลผูกกับเบราว์เซอร์นี้ (ยังไม่ต้องสมัครสมาชิก)</p>

        {rows === null && <p className="text-ink-soft">กำลังโหลด…</p>}
        {rows?.length === 0 && (
          <div className="sticker bg-white p-8 text-center">
            <p>ยังไม่มีของขวัญเลย</p>
            <Link href="/bouquet" className="btn btn-primary mt-4">จัดช่อแรกกันเลย</Link>
          </div>
        )}

        <ul className="space-y-4">
          {rows?.map((g) => {
            const st = giftStatus(g);
            const n = g.payload?.stems?.length ?? 0;
            const newCount = g.replies.filter((r) => !r.seen).length;
            return (
              <li key={g.id} className="sticker bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      {g.type === "photobooth" ? "แถบรูป" : g.type === "cake" ? "เค้ก" : g.type === "crochet" ? "ตุ๊กตาถัก" : "ช่อดอกไม้"}{g.recipient_name ? ` ถึง ${g.recipient_name}` : ""}
                      {newCount > 0 && <span className="ml-2 rounded-full bg-pink-deep px-2 text-xs text-white">ใหม่ {newCount}</span>}
                    </h2>
                    <p className="text-xs text-ink-soft">
                      {g.type === "photobooth"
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
                          <span className="ml-2 text-[11px] text-ink-soft">{formatThaiDate(r.created_at)}</span>
                        </p>
                      ))}
                  </div>
                )}

                {g.contributions.length > 0 && (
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

                <div className="mt-4 flex flex-wrap gap-2">
                  {g.status === "sent" && (
                    <button
                      className="chip text-sm"
                      onClick={async () => {
                        await navigator.clipboard.writeText(giftUrl(g.slug));
                        setCopied(g.id);
                        setTimeout(() => setCopied(null), 1500);
                      }}
                    >
                      {copied === g.id ? "คัดลอกแล้ว" : "คัดลอกลิงก์"}
                    </button>
                  )}
                  {g.status === "sent" && <Link className="chip text-sm" href={`/g/${g.slug}`}>ดูแบบผู้รับ</Link>}
                  {!g.opened_at && <Link className="chip text-sm" href={`/${g.type === "photobooth" ? "photobooth" : g.type === "cake" ? "cake" : g.type === "crochet" ? "crochet" : "bouquet"}?edit=${g.id}`}>{g.status === "draft" ? "ทำต่อ" : "แก้ไข"}</Link>}
                  <button className="chip text-sm" onClick={() => remove(g.id)}>ลบ</button>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
