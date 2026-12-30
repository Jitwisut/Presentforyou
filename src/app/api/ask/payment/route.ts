import { createClient } from "@supabase/supabase-js";
import promptpay from "promptpay-qr";
import QRCode from "qrcode";
import { globePlan } from "@/lib/globe";
import { DOLL_PLANS } from "@/lib/dollPlans";
import { ASK_PLANS } from "@/lib/askPlans";
import { movesUp, orderPlan, PACKAGE_ORDERS, type PackageOrder } from "@/lib/packages";
import { checkSlip } from "@/lib/slip2go";
import { freeModeOn, livePaymentConfig } from "@/lib/payments";
import { serverSupabase } from "@/lib/supabase-server";

// New orders are packages only. Legacy per-product plans stay in this table so orders opened before
// the packages launched can still be verified with their slip.
const products = { ...ASK_PLANS, ...DOLL_PLANS, snowglobe: globePlan, ...PACKAGE_ORDERS };
const validOrder = (plan: unknown): plan is keyof typeof products => typeof plan === "string" && Object.hasOwn(products, plan) && plan !== "free";
const validNewPlan = (plan: unknown): plan is PackageOrder => typeof plan === "string" && Object.hasOwn(PACKAGE_ORDERS, plan);

/** Lets client components know whether checkout is open before they show a pay button. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("gift");
  if (id !== null) {
    if (!uuid.test(id)) return fail("เลขร่างไม่ถูกต้อง");
    const token = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) return fail("กรุณาเข้าสู่ระบบใหม่", 401);
    const { data: { user } } = await serverSupabase().auth.getUser(token);
    if (!user) return fail("กรุณาเข้าสู่ระบบใหม่", 401);
    const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.from("ask_orders").select("id,plan,baht,paid_at,created_at")
      .eq("owner_id", user.id).eq("gift_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) return fail("โหลดรายการไม่ได้", 503);
    return reply({ order: data });
  }
  // Every builder asks this on load: cache it at Vercel's edge only (browsers re-ask), so an admin change lands within a minute.
  return Response.json({ enabled: (await freeModeOn()) === false && !!(await livePaymentConfig()) }, {
    headers: { "Cache-Control": "no-store", "CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" },
  });
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => reply({ error }, status);

export async function POST(req: Request) {
  const config = await livePaymentConfig();
  if (!config) return fail("ยังไม่เปิดรับชำระเงิน คุณลองดูตัวอย่างหรือส่งแบบฟรีได้", 503);
  const token = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return fail("กรุณาเปิดร่างในเบราว์เซอร์เดิม", 401);
  const { data: { user } } = await serverSupabase().auth.getUser(token);
  if (!user) return fail("กรุณาเปิดร่างในเบราว์เซอร์เดิม", 401);
  const length = Number(req.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length <= 0 || length > 4_100_000) return fail("ขนาดไฟล์ต้องไม่เกิน 4 MB", 413);
  const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const type = req.headers.get("content-type") ?? "";
  if (type.startsWith("application/json") && length < 1024) {
    // Existing transfers can still be verified. Never issue a new QR during a promotion or an outage.
    const free = await freeModeOn();
    if (free === null) return fail("ตรวจราคาไม่ได้ กรุณาลองใหม่ก่อนโอน", 503);
    if (free) return fail("ช่วงนี้ส่งฟรี ไม่ต้องโอน กรุณาเลือกแพ็กอีกครั้ง", 409);
    const body = await req.json().catch(() => null);
    const plan: unknown = body?.plan;
    if (!validNewPlan(plan) || typeof body.giftId !== "string" || !uuid.test(body.giftId)) return fail("ข้อมูลรายการไม่ถูกต้อง");
    const amount = products[plan].price;
    const { data: gift, error: readError } = await db.from("gifts").select("type,tier,package,free_unlocked_at,ask_plan,doll_plan")
      .eq("owner_id", user.id).eq("id", body.giftId).maybeSingle();
    if (readError || !gift || !movesUp(gift).some((p) => orderPlan(p, gift) === plan))
      return fail("โปรดตรวจสถานะในของขวัญของฉันก่อนชำระเงิน", 409);
    // A PromptPay QR cannot be taken back, so a second price is only opened once the sender says the first was not paid.
    if (body.replace !== true) {
      const { data: open, error: openError } = await db.from("ask_orders").select("plan,baht")
        .eq("owner_id", user.id).eq("gift_id", body.giftId).neq("plan", plan).is("paid_at", null)
        .gt("created_at", new Date(Date.now() - 86400000).toISOString())
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (openError) return fail("ตรวจรายการเดิมไม่ได้ กรุณาลองใหม่ก่อนโอน", 503);
      if (open) {
        const name = validOrder(open.plan) ? products[open.plan].name : "แพ็กเกจเดิม";
        return reply({ code: "open_order", error: `มี QR ของ ${name} ${open.baht} บาทค้างอยู่ ถ้าโอนไปแล้ว ให้ยกเลิกแล้วเลือก ${name} เพื่อแนบสลิป ถ้ายังไม่ได้โอน กดยืนยันเพื่อใช้ QR ใหม่แทน` }, 409);
      }
    }
    const { data, error } = await db.rpc("ask_checkout", {
      p_owner: user.id, p_gift: body.giftId, p_plan: plan, p_baht: amount,
    });
    if (error || !data?.id) return fail("เปิดรายการไม่ได้ กรุณาเช็กสถานะร่างในของขวัญของฉัน", 409);
    const qr = await QRCode.toDataURL(promptpay(config.receiver.accountNumber, { amount }), { width: 600, margin: 4 });
    return reply({ id: data.id, plan, amount, qr, name: config.receiver.accountNameTH,
      expires: new Date(Date.parse(data.created_at) + 86400000).toISOString() });
  }
  if (!type.startsWith("multipart/form-data")) return fail("รูปแบบไม่ถูกต้อง");
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const id = form?.get("id");
  if (typeof id !== "string" || !uuid.test(id)) return fail("ไม่พบรายการ");
  if (!(file instanceof File) || !file.size || file.size > 4_000_000 || !["image/jpeg", "image/png"].includes(file.type))
    return fail("กรุณาเลือกรูปสลิป JPG หรือ PNG ไม่เกิน 4 MB");
  const { data: order, error } = await db.rpc("ask_begin_check", { p_owner: user.id, p_order: id });
  if (error || !order?.id || !validOrder(order.plan) || products[order.plan as keyof typeof products].price !== order.baht)
    return fail("ตรวจสถานะรายการในของขวัญของฉัน หากเพิ่งส่งสลิป กรุณารออย่างน้อย 10 วินาทีก่อนลองอีกครั้ง", 409);
  try {
    const slip = await checkSlip(file, order.baht, order.created_at, config);
    if (!slip.hash) return fail(slip.error ?? "ตรวจสอบสลิปไม่ได้", 422);
    const paid = await db.rpc("ask_redeem", {
      p_order: id, p_owner: user.id, p_hash: slip.hash, p_transferred: slip.transferred,
    });
    if (paid.error || paid.data !== true) return fail("ยังยืนยันสิทธิ์ไม่ได้ กรุณาเก็บสลิปและเลขรายการไว้ติดต่อผู้ดูแล", 409);
    return reply({ paid: true });
  } catch {
    return fail("บริการตรวจสลิปยังไม่ตอบกลับ โปรดเช็กสถานะและลองส่งสลิปเดิมภายหลัง", 503);
  }
}
