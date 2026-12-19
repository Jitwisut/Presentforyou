/** Accounts are "username + password". Supabase needs an email, so each username gets a private placeholder address
 *  that is never mailed; it only makes the username unique and lets the normal password sign-in work. */
export const USER_DOMAIN = "user.presentmellow.invalid";
export const PLACEHOLDER_SUFFIX = ".presentmellow.invalid";
export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
export const PASSWORD_MIN = 8;
const RESERVED = new Set(["admin", "administrator", "root", "support", "system", "presentmellow", "staff", "line", "google", "null", "undefined"]);

export const normalizeUsername = (u: string) => u.trim().toLowerCase();
export const usernameEmail = (u: string) => `${normalizeUsername(u)}@${USER_DOMAIN}`;
export const isPlaceholderEmail = (e: string | null | undefined) => !!e && e.toLowerCase().endsWith(PLACEHOLDER_SUFFIX);
/** The username inside a placeholder address, or null for any other address. */
export const usernameOf = (email: string | null | undefined) =>
  email && email.toLowerCase().endsWith("@" + USER_DOMAIN) ? email.slice(0, email.indexOf("@")) : null;

/** Thai error for a username that cannot be used, or null if it is fine. */
export function checkUsername(raw: string) {
  const u = normalizeUsername(raw);
  if (!USERNAME_RE.test(u)) return "ชื่อผู้ใช้ใช้ได้เฉพาะ a-z ตัวเลข และ _ ยาว 3–20 ตัว";
  if (RESERVED.has(u)) return "ชื่อผู้ใช้นี้ใช้ไม่ได้";
  return null;
}
