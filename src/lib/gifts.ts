"use client";

import { clearSchedule, draftTime, scheduleAccount, scheduleScope } from "./useSchedule";
import { extrasPatch, extrasSaved, forgetExtras } from "./forever";
import { trackGiftCreated } from "./analytics";
import { allowedDoll, type DollDoc } from "./doll";
import { musicTrack } from "./music";
import { ensureUser, supabase } from "./supabase";
import { FLOWER_BY_KIND, SIZE_LIMIT, makeStem, slotFor, type BouquetPayload, type FlowerKind, type Stem } from "./bouquet";

export type GiftType = "bouquet" | "cake" | "crochet" | "photobooth" | "ask" | "christmas" | "snowglobe" | "card" | "jar" | "grow" | "countdown";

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
  extras?: unknown;
  tier: "free" | "days_7" | "days_15" | "month" | "year";
  status: "draft" | "sent";
  unlock_at: string | null;
  sent_at: string | null;
  expires_at: string | null;
  opened_at: string | null;
  created_at: string;
  updated_at?: string;
  draft_unlock_at?: string | null;
  /** Set when the package was unlocked by the admin's free mode instead of a payment. */
  free_unlocked_at?: string | null;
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

/** Sending a draft whose free package ran out: it was not sent, and `row` is the same draft back on Starter. */
export class FreePackageEndedError extends Error {
  row: GiftRow<unknown>;
  constructor(row: GiftRow<unknown>) {
    super(row.type === "crochet"
      ? "แพ็กฟรีของชิ้นนี้หมดเวลาแล้ว ชุดและข้อความยังอยู่ แต่ตัวพิเศษกับตัวคู่เปลี่ยนกลับเป็นแบบฟรี ตรวจตุ๊กตาแล้วเลือกแพ็กใหม่ก่อนส่ง"
      : "แพ็กฟรีของชิ้นนี้หมดเวลาแล้ว ของขวัญที่แต่งไว้ยังอยู่ครบ เลือกแพ็กใหม่แล้วส่งได้เลย");
    this.row = row;
  }
}

/** The database refuses a new gift from an account that made very many (see 20270101000000_audit_fixes.sql). */
const insertError = (error: { message: string }) => error.message === "gift_limit"
  ? new Error("สร้างของขวัญถี่เกินไปหรือมีของขวัญเยอะเกินไปแล้ว รอ 1 ชั่วโมงแล้วลองใหม่ หรือลบชิ้นที่ไม่ใช้ในของขวัญของฉัน") : error;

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
  version?: string,
): Promise<GiftRow<P>> {
  const media = (payload as { media?: { music?: unknown } })?.media;
  if (media?.music != null && !musicTrack(media.music)) {
    payload = { ...payload, media: { ...media, music: null } };
  }
  const scope = scheduleScope();
  const timing = draftOnly || !id ? { draft_unlock_at: draftTime()?.toISOString() ?? null, ...extrasPatch() } : {};
  const user = await ensureUser();
  if (scope !== scheduleScope() || scheduleAccount() !== (user.is_anonymous ? null : user.id)) {
    throw new Error("บัญชีหรือร่างที่เปิดเปลี่ยนไป กรุณาเปิดร่างใหม่จากของขวัญของฉัน");
  }
  const sb = supabase();
  if (id) {
    if (!version) throw new Error("ยังไม่ได้ตรวจฉบับล่าสุด เชื่อมต่ออินเทอร์เน็ตแล้วโหลดร่างใหม่ก่อนบันทึก");
    const update = sb.from("gifts").update({ payload, ...extra, ...timing }).eq("id", id).eq("updated_at", version);
    const { data, error } = await (draftOnly ? update.eq("status", "draft") : update).select().maybeSingle();
    if (error) throw error;
    if (!data) {
      // RLS lets the owner edit only until the recipient opens it
      const { data: row, error: readError } = await sb.from("gifts").select("*").eq("id", id).maybeSingle();
      if (readError) throw readError;
      if (draftOnly && row?.status === "sent") return row as GiftRow<P>;
      if (row?.opened_at) throw new GiftLockedError("ผู้รับเปิดของขวัญชิ้นนี้ไปแล้ว เลยแก้ไขไม่ได้ — ทำชิ้นใหม่แล้วส่งลิงก์ใหม่แทนนะ");
      if (row) throw new Error("ร่างถูกแก้ไขแล้วในอีกหน้าหรืออุปกรณ์ กรุณาเก็บสำเนาข้อความและเปิดฉบับล่าสุดก่อนส่ง");
      throw new Error("ไม่พบของขวัญชิ้นนี้");
    }
    extrasSaved(data);
    return data as GiftRow<P>;
  }
  const { data, error } = await sb
    .from("gifts")
    .insert({ owner_id: user.id, type, payload, ...extra, ...timing })
    .select()
    .single();
  if (error) throw insertError(error);
  extrasSaved(data);
  return data as GiftRow<P>;
}

/**
 * The same gift again as a new draft, for somebody else. The package stays with the first one, and so do friends' additions and
 * replies. A doll goes back to a free animal without a partner, because the copy starts without a package.
 */
export async function copyGift(g: GiftRow<unknown>): Promise<string> {
  const user = await ensureUser();
  const payload = g.type === "crochet" ? allowedDoll(g.payload as Partial<DollDoc>, null) : g.payload;
  const { data, error } = await supabase().from("gifts")
    .insert({ owner_id: user.id, type: g.type, payload, sender_name: g.sender_name, recipient_name: "", group_mode: g.group_mode, extras: g.extras ?? {} })
    .select("id").single();
  if (error) throw insertError(error);
  return data.id;
}

export async function sendGift<P = BouquetPayload>(id: string, unlockAt: Date | null, version?: string): Promise<GiftRow<P>> {
  const scope = scheduleScope();
  if (!version) throw new Error("กรุณาตรวจสอบแบบร่างอีกครั้งก่อนส่ง");
  const { data, error } = await supabase().rpc("publish_draft", { p_id: id, p_version: version, p_unlock_at: unlockAt?.toISOString() ?? null });
  if (error?.message === "draft_changed") throw new Error("มีการเปลี่ยนเนื้อหาหรือเวลา โปรดเปิดร่างล่าสุดแล้วตรวจอีกครั้งก่อนส่ง");
  if (error?.message === "unlock_too_far") throw new Error("เลือกเวลาเปิดภายใน 400 วัน");
  if (error?.message === "unlock_in_past") throw new Error("เวลาเปิดผ่านไปแล้ว กรุณาเลือกเวลาใหม่");
  if (error) throw error;
  if (data?.status === "draft") throw new FreePackageEndedError(data as GiftRow<unknown>);
  if (data?.status !== "sent" || !data.slug) throw new Error("สร้างลิงก์ของขวัญไม่สำเร็จ ลองใหม่อีกครั้ง");
  clearSchedule(scope);
  forgetExtras();
  trackGiftCreated(data as GiftRow<P>);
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
