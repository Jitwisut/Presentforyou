"use client";

import { clearSchedule, rememberSchedule } from "./useSchedule";
import { musicTrack } from "./music";
import { ensureUser, supabase } from "./supabase";
import { FLOWER_BY_KIND, SIZE_LIMIT, makeStem, slotFor, type BouquetPayload, type FlowerKind, type Stem } from "./bouquet";

export type GiftType = "bouquet" | "cake" | "crochet" | "photobooth" | "ask" | "christmas" | "snowglobe" | "card" | "jar" | "grow";

export interface GiftRow<P = BouquetPayload> {
  id: string;
  slug: string;
  group_token: string;
  type: GiftType;
  payload: P;
  sender_name: string | null;
  recipient_name: string | null;
  group_mode: boolean;
  doll_plan?: import("./dollPlans").DollPlan | "free";
  ask_plan?: import("./askPlans").AskPlan;
  package?: import("./packages").PackageId;
  tier: "free" | "days_7" | "days_15" | "month" | "year";
  status: "draft" | "sent";
  unlock_at: string | null;
  sent_at: string | null;
  expires_at: string | null;
  opened_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Contribution {
  id?: string;
  name: string;
  message?: string;
  /** bouquet: a flower · cake: a candle {kind:"candle", color, style} · photobooth: {slot, photo} */
  flower: { kind: FlowerKind; color: string };
}

export const giftUrl = (slug: string) => `${location.origin}/g/${slug}`;
export const joinUrl = (token: string) => `${location.origin}/join/${token}`;

/** Saving edits after the recipient opened the gift: the message is meant for the sender as is. */
export class GiftLockedError extends Error {}

/** What a builder shows when a save / send fails. */
export const saveErrorText = (e: unknown) =>
  e instanceof Error && /[ก-๙]/.test(e.message) ? e.message : "บันทึกไม่สำเร็จ ตรวจการเชื่อมต่อและสถานะในของขวัญของฉันก่อนลองอีกครั้ง";

/** Create or update the sender's gift row (draft or still-unopened sent gift). */
export async function saveGift<P = BouquetPayload>(
  id: string | null,
  type: GiftType,
  payload: P,
  extra: { sender_name: string; recipient_name: string; group_mode: boolean },
  draftOnly = false,
): Promise<GiftRow<P>> {
  const media = (payload as { media?: { music?: unknown } })?.media;
  if (media?.music != null && !musicTrack(media.music)) {
    payload = { ...payload, media: { ...media, music: null } };
  }
  const user = await ensureUser();
  const sb = supabase();
  if (id) {
    const update = sb.from("gifts").update({ payload, ...extra }).eq("id", id);
    const { data, error } = await (draftOnly ? update.eq("status", "draft") : update).select().maybeSingle();
    if (error) throw error;
    if (!data) {
      // RLS lets the owner edit only until the recipient opens it
      const { data: row, error: readError } = await sb.from("gifts").select("*").eq("id", id).maybeSingle();
      if (readError) throw readError;
      if (draftOnly && row?.status === "sent") return row as GiftRow<P>;
      if (row?.opened_at) throw new GiftLockedError("ผู้รับเปิดของขวัญชิ้นนี้ไปแล้ว เลยแก้ไขไม่ได้ — ทำชิ้นใหม่แล้วส่งลิงก์ใหม่แทนนะ");
      throw new Error("ไม่พบของขวัญชิ้นนี้");
    }
    if (data.status === "draft") rememberSchedule(id);
    return data as GiftRow<P>;
  }
  const { data, error } = await sb
    .from("gifts")
    .insert({ owner_id: user.id, type, payload, ...extra })
    .select()
    .single();
  if (error) throw error;
  rememberSchedule(data.id);
  return data as GiftRow<P>;
}

export async function sendGift<P = BouquetPayload>(id: string, unlockAt: Date | null): Promise<GiftRow<P>> {
  const { data, error } = await supabase().rpc("send_gift", { p_id: id, p_unlock_at: unlockAt?.toISOString() ?? null });
  if (error?.message === "unlock_too_far") throw new Error("เลือกเวลาเปิดภายใน 400 วัน");
  if (error?.message === "unlock_in_past") throw new Error("เวลาเปิดผ่านไปแล้ว กรุณาเลือกเวลาใหม่");
  if (error) throw error;
  if (data?.status !== "sent" || !data.slug) throw new Error("สร้างลิงก์ของขวัญไม่สำเร็จ ลองใหม่อีกครั้ง");
  clearSchedule(id);
  return data as GiftRow<P>;
}

export async function ownerContributions(giftId: string): Promise<Contribution[]> {
  const { data } = await supabase()
    .from("contributions")
    .select("id,name,message,flower")
    .eq("gift_id", giftId)
    .order("created_at");
  return (data as Contribution[]) ?? [];
}

/** Turn friends' contributions into stems, slotted between the sender's flowers. */
export function contributionStems(list: Contribution[], startIndex: number, wrap: BouquetPayload["wrap"]): Stem[] {
  const flowers = list.filter((c) => c.flower?.kind && FLOWER_BY_KIND[c.flower.kind]);
  const capacity = Math.max(SIZE_LIMIT[wrap.size], startIndex + flowers.length);
  return flowers.map((c, i) => {
    const stem = makeStem(c.flower.kind, c.flower.color, c.name);
    return slotFor({ ...stem, id: c.id ?? `c${i}`, scale: 1 }, startIndex + i, capacity, wrap.style);
  });
}

export function giftStatus(g: GiftRow<unknown>, now = Date.now()) {
  if (g.status === "draft") return { label: "ร่าง", tone: "bg-white" };
  if (g.expires_at && new Date(g.expires_at).getTime() < now) return { label: "หมดอายุ", tone: "bg-white opacity-70" };
  if (g.opened_at) return { label: "เปิดดูแล้ว", tone: "bg-mint" };
  if (g.unlock_at && new Date(g.unlock_at).getTime() > now) return { label: "รอถึงเวลาเปิด", tone: "bg-butter" };
  return { label: "ส่งแล้ว ยังไม่เปิด", tone: "bg-sky" };
}
