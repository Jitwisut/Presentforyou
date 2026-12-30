import "server-only";
import { adminDb } from "./adminAuth";
import type { GiftType } from "./gifts";
import { productOfPlan } from "./adminLabels";
import type { ReviewReason, ReviewStatus } from "./reviewLabels";

/** Every loader returns data or a readable error, so a missing migration shows a message instead of a crash. */
export type Loaded<T> = { ok: true; data: T } | { ok: false; error: string };
async function load<T>(fn: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: /relation|function|schema cache|does not exist/i.test(msg) ? "ไม่พบตารางหรือฟังก์ชันที่ต้องใช้ ให้ผู้ดูแลตรวจ migration และโหลดใหม่" : "อ่านข้อมูลไม่สำเร็จ กรุณาลองใหม่" };
  }
}
function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

// ---------------------------------------------------------------- dashboard
export interface Dashboard {
  asOf: number; revenue30: number[]; revenueMonth: number; revenuePrev: number; ordersMonth: number; ordersPrev: number;
  sentMonth: number; sentPrev: number; opened: number; sentTotal: number; byType: { type: GiftType; count: number }[];
  pendingOrders: number; reportsOpen: number;
}
export const loadDashboard = () => load<Dashboard>(async () => {
  const d = must(await adminDb().rpc("admin_dashboard")) as Record<string, number> & { revenue_30: number[]; by_type: Record<string, number> };
  const byType = Object.entries(d.by_type ?? {}).map(([type, count]) => ({ type: type as GiftType, count: Number(count) }));
  return {
    asOf: Date.now(), revenue30: d.revenue_30 ?? [], revenueMonth: d.revenue_month, revenuePrev: d.revenue_prev,
    ordersMonth: d.orders_month, ordersPrev: d.orders_prev, sentMonth: d.sent_month, sentPrev: d.sent_prev,
    opened: d.opened, sentTotal: d.sent_total, byType: byType.sort((a, b) => b.count - a.count),
    pendingOrders: d.pending_orders, reportsOpen: d.reports_open,
  };
});

// ---------------------------------------------------------------- orders
export type OrderStatus = "paid" | "waiting" | "retry" | "expired";
export interface OrderRow { id: string; at: string; product: GiftType; plan: string; amount: number; attempts: number; status: OrderStatus }
export const loadOrders = (limit = 50, start = 0, status = "", q = "") => load<OrderRow[]>(async () => {
  const cutoff = new Date(Date.now() - 86400000).toISOString();
  const query = adminDb().from("ask_orders")
    .select("id,plan,baht,created_at,paid_at,attempts,gifts(type)");
  if (q && !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(q)) return [];
  if (q) query.eq("id", q);
  if (status === "paid") query.not("paid_at", "is", null);
  if (status === "expired") query.is("paid_at", null).lte("created_at", cutoff);
  if (status === "waiting" || status === "retry") {
    query.is("paid_at", null).gt("created_at", cutoff);
    if (status === "retry") query.gt("attempts", 0);
    else query.eq("attempts", 0);
  }
  const rows = must(await query.order("created_at", { ascending: false }).order("id").range(start, start + limit - 1)) as unknown as
    { id: string; plan: string; baht: number; created_at: string; paid_at: string | null; attempts: number; gifts: { type: GiftType } | null }[];
  const now = Date.now();
  return rows.map((r) => {
    const fresh = now - Date.parse(r.created_at) < 86_400_000;
    return {
      id: r.id, at: r.created_at, product: r.gifts?.type ?? productOfPlan(r.plan), plan: r.plan, amount: r.baht, attempts: r.attempts,
      status: r.paid_at ? "paid" : !fresh ? "expired" : r.attempts > 0 ? "retry" : "waiting",
    };
  });
});

// ---------------------------------------------------------------- gifts
export type GiftStatus = "live" | "scheduled" | "expired" | "draft";
export interface GiftListRow { slug: string; type: GiftType; created: string; unlock: string | null; expires: string | null; opened: boolean; status: GiftStatus; plan: string }
export const loadGifts = (limit = 50, start = 0, status = "") => load<GiftListRow[]>(async () => {
  const at = new Date().toISOString();
  const query = adminDb().from("gifts")
    .select("slug,type,status,created_at,unlock_at,expires_at,opened_at,ask_plan,doll_plan,tier,package");
  if (status === "draft") query.eq("status", "draft");
  if (status === "expired") query.eq("status", "sent").lt("expires_at", at);
  if (status === "live" || status === "scheduled") {
    query.eq("status", "sent").or(`expires_at.is.null,expires_at.gte.${at}`);
    if (status === "scheduled") query.gt("unlock_at", at);
    else query.or(`unlock_at.is.null,unlock_at.lte.${at}`);
  }
  const rows = must(await query.order("created_at", { ascending: false }).order("id").range(start, start + limit - 1)) as unknown as
    { slug: string; type: GiftType; status: "draft" | "sent"; created_at: string; unlock_at: string | null; expires_at: string | null; opened_at: string | null; ask_plan: string | null; doll_plan: string | null; tier: string; package: string }[];
  const now = Date.now();
  return rows.map((g) => ({
    slug: g.slug, type: g.type, created: g.created_at, unlock: g.unlock_at, expires: g.expires_at, opened: !!g.opened_at,
    plan: g.package !== "starter" ? g.package : g.type === "ask" && g.ask_plan && g.ask_plan !== "free" ? g.ask_plan : g.type === "crochet" && g.doll_plan && g.doll_plan !== "free" ? g.doll_plan : g.tier === "free" ? "free" : g.tier,
    status: g.status === "draft" ? "draft" : g.expires_at && Date.parse(g.expires_at) < now ? "expired" : g.unlock_at && Date.parse(g.unlock_at) > now ? "scheduled" : "live",
  }));
});

// ---------------------------------------------------------------- reports (cake showcase)
export interface ReportRow { id: string; title: string; reports: number; likes: number; hidden: boolean; created: string }
export const loadReports = (limit = 50, start = 0) => load<ReportRow[]>(async () => {
  const rows = must(await adminDb().from("cake_showcase").select("id,title,reports,likes,hidden,created_at")
    .or("reports.gt.0,hidden.eq.true").order("reports", { ascending: false }).order("id").range(start, start + limit - 1)) as { id: string; title: string; reports: number; likes: number; hidden: boolean; created_at: string }[];
  return rows.map((r) => ({ id: r.id, title: r.title, reports: r.reports, likes: r.likes, hidden: r.hidden, created: r.created_at }));
});

// ---------------------------------------------------------------- payments + settings
export interface AccountRow { id: string; label: string; holder: string; kind: "phone" | "taxid"; number: string; primary: boolean; active: boolean }
export interface PaymentState {
  accounts: AccountRow[]; enabled: boolean | null;
  env: { key: string; ok: boolean; note: string }[];
}
export const loadPayments = () => load<PaymentState>(async () => {
  const db = adminDb();
  const accounts = must(await db.from("payment_accounts").select("id,label,holder_name,kind,number,is_primary,active").order("created_at")) as
    { id: string; label: string; holder_name: string; kind: "phone" | "taxid"; number: string; is_primary: boolean; active: boolean }[];
  const setting = must(await db.from("site_settings").select("value").eq("key", "payments_enabled").maybeSingle()) as { value: unknown } | null;
  const set = (k: string) => !!process.env[k]?.trim();
  return {
    accounts: accounts.map((a) => ({ id: a.id, label: a.label, holder: a.holder_name, kind: a.kind, number: a.number, primary: a.is_primary, active: a.active })),
    enabled: typeof setting?.value === "boolean" ? setting.value : null,
    env: [
      { key: "SLIP2GO_API_URL", ok: /^https:\/\/[a-z0-9-]+\.slip2go\.com$/.test(process.env.SLIP2GO_API_URL?.trim().replace(/\/$/, "") ?? ""), note: "https://ชื่อ.slip2go.com เฉพาะโฮสต์" },
      { key: "SLIP2GO_SECRET_KEY", ok: set("SLIP2GO_SECRET_KEY"), note: "คีย์ลับสำหรับตรวจสลิป ตั้งในตัวแปรเซิร์ฟเวอร์เท่านั้น" },
      { key: "SUPABASE_SERVICE_ROLE_KEY", ok: set("SUPABASE_SERVICE_ROLE_KEY"), note: "ใช้บันทึกรายการโอนฝั่งเซิร์ฟเวอร์" },
    ],
  };
});

/** Free mode switch for the settings page; false when it was never saved. */
export const loadFreeMode = () => load<boolean>(async () => {
  const row = must(await adminDb().from("site_settings").select("value").eq("key", "free_mode").maybeSingle()) as { value: unknown } | null;
  return row?.value === true;
});

// ---------------------------------------------------------------- error log
export interface ErrorRow { id: number; at: string; source: "browser" | "server"; message: string; path: string | null; digest: string | null; stack: string | null; ua: string | null }
export interface ErrorLog { rows: ErrorRow[]; lastDay: number }
export const loadErrors = (limit: number, offset = 0) => load<ErrorLog>(async () => {
  const db = adminDb();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [rows, day] = await Promise.all([
    db.from("app_errors").select("id,created_at,source,message,path,digest,stack,user_agent").order("created_at", { ascending: false }).range(offset, offset + limit - 1),
    db.from("app_errors").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  const data = must(rows) as { id: number; created_at: string; source: "browser" | "server"; message: string; path: string | null; digest: string | null; stack: string | null; user_agent: string | null }[];
  if (day.error) throw new Error(day.error.message);
  return {
    rows: data.map((r) => ({ id: r.id, at: r.created_at, source: r.source, message: r.message, path: r.path, digest: r.digest, stack: r.stack, ua: r.user_agent })),
    lastDay: day.count ?? 0,
  };
});

export interface AdminListRow { id: string; role: string; created: string; email: string }
export const loadAdmins = () => load<AdminListRow[]>(async () => {
  const db = adminDb();
  const rows = must(await db.from("admins").select("user_id,role,created_at").order("created_at")) as { user_id: string; role: string; created_at: string }[];
  const emails = await Promise.all(rows.map(async (r) => (await db.auth.admin.getUserById(r.user_id)).data.user?.email ?? "—"));
  return rows.map((r, i) => ({ id: r.user_id, role: r.role, created: r.created_at, email: emails[i] }));
});

export interface AuditRow { id: number; at: string; action: string; detail: Record<string, unknown> }
export const loadAudit = (limit = 20) => load<AuditRow[]>(async () => {
  const rows = must(await adminDb().from("admin_audit").select("id,created_at,action,detail").order("created_at", { ascending: false }).limit(limit)) as
    { id: number; created_at: string; action: string; detail: Record<string, unknown> }[];
  return rows.map((r) => ({ id: r.id, at: r.created_at, action: r.action, detail: r.detail }));
});

// ---------------------------------------------------------------- reviews
export interface ReviewRow { id: string; type: GiftType; rating: number; body: string; name: string; status: ReviewStatus; reason: ReviewReason | null; updated: string }
export const loadReviews = (limit: number, start = 0, status = "") => load<ReviewRow[]>(async () => {
  let query = adminDb().from("reviews").select("id,rating,body,display_name,status,reason,updated_at,gifts(type)");
  if (["pending", "published", "hidden"].includes(status)) query = query.eq("status", status);
  const rows = must(await query.order("updated_at", { ascending: false }).order("id").range(start, start + limit - 1)) as unknown as
    { id: string; rating: number; body: string; display_name: string; status: ReviewStatus; reason: ReviewReason | null; updated_at: string; gifts: { type: GiftType } }[];
  return rows.map(r => ({ id: r.id, type: r.gifts.type, rating: r.rating, body: r.body, name: r.display_name, status: r.status, reason: r.reason, updated: r.updated_at }));
});
export const countPendingReviews = () => load<number>(async () => {
  const { count, error } = await adminDb().from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending");
  if (error) throw new Error(error.message);
  return count ?? 0;
});
