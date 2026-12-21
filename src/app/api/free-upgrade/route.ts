import { createClient } from "@supabase/supabase-js";
import { isPaidPackage } from "@/lib/packages";
import { freeModeOn } from "@/lib/payments";
import { serverSupabase } from "@/lib/supabase-server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => reply({ error }, status);

/** Free mode only: unlocks Lover or Forever on the sender's own draft without an order. The database re-checks the switch. */
export async function POST(req: Request) {
  const free = await freeModeOn();
  if (free === null) return fail("ตรวจราคาไม่ได้ กรุณาลองใหม่", 503);
  if (!free) return fail("ตอนนี้ปิดโหมดส่งฟรีแล้ว กรุณาโหลดหน้าใหม่เพื่อดูราคาล่าสุด", 409);
  const token = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return fail("กรุณาเปิดร่างในเบราว์เซอร์เดิม", 401);
  const { data: { user } } = await serverSupabase().auth.getUser(token);
  if (!user) return fail("กรุณาเปิดร่างในเบราว์เซอร์เดิม", 401);
  const body = await req.json().catch(() => null);
  if (!isPaidPackage(body?.plan) || typeof body?.giftId !== "string" || !uuid.test(body.giftId)) return fail("ข้อมูลรายการไม่ถูกต้อง");
  const db = createClient(process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("free_upgrade", { p_owner: user.id, p_gift: body.giftId, p_package: body.plan });
  if (error) return fail("ปลดล็อกไม่สำเร็จ ลองใหม่อีกครั้ง", 503);
  if (data !== true) return fail("ปลดล็อกไม่ได้ ของขวัญชิ้นนี้อาจส่งไปแล้วหรือมีแพ็กเกจอยู่แล้ว", 409);
  return reply({ ok: true });
}
