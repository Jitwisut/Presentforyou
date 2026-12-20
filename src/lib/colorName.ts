/** Spoken colour family plus the precise code for comparing nearby shades. */
export function colorName(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  if (delta < 12) return (max > 235 ? "ขาว" : max < 40 ? "ดำ" : "เทา") + " " + hex;
  const hue = ((max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta) * 60 + 360) % 360;
  const name = hue < 13 || hue >= 345 ? (min > 115 ? "ชมพู" : "แดง")
    : hue < 43 ? (max < 180 ? "น้ำตาล" : "ส้ม") : hue < 70 ? "เหลือง"
    : hue < 165 ? "เขียว" : hue < 195 ? "เขียวอมฟ้า" : hue < 250 ? (max > 195 ? "ฟ้า" : "น้ำเงิน")
    : hue < 300 ? "ม่วง" : "ชมพู";
  return name + (min > 165 ? "อ่อน" : max < 130 ? "เข้ม" : "") + " " + hex;
}
