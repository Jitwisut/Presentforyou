import type { ReactNode } from "react";
import Fireworks from "./scenes/Fireworks";
import Plant from "./scenes/Plant";
import OpenCard from "./scenes/OpenCard";
import LetterJar from "./scenes/LetterJar";
import SnowGlobe from "./scenes/SnowGlobe";
import LitTree from "./scenes/LitTree";
import { Bear, Cake, FlowerPot, LoveLetter, PhotoStrip } from "./scenes/pictures";

export type Gift = {
  href: string;
  /** in the pieces it may be broken into: browsers cut Thai titles in odd places */
  title: string[];
  desc: string;
  /** what it costs to send, on its own line so it can be compared across gifts */
  price?: string;
  /** the drawing; it fills the picture area of the tile */
  scene: ReactNode;
  /** class names in gallery.module.css: size and place in the gallery, and the shape of its frame.
      Leave it out for a new gift: it gets a plain tile after the others until it has a design of its own. */
  look?: "countdown" | "grow" | "card" | "jar" | "globe" | "christmas" | "bouquet" | "cake" | "crochet" | "photobooth" | "ask";
};

/** In reading order at every width: the rows are filled from this list, never re-ordered in CSS. */
export const GIFTS: Gift[] = [
  { href: "/countdown", look: "countdown", title: ["นับถอยหลัง", "ด้วยกัน"], desc: "เปิดห้องเคาต์ดาวน์ปีใหม่หรือวันเกิด ชวนเพื่อนเขียนคำอวยพร แล้วดูทุกข้อความกลายเป็นพลุพร้อมกัน", price: "เริ่มฟรี", scene: <Fireworks /> },
  { href: "/grow", look: "grow", title: ["ต้นไม้ที่โต", "ทุกวัน"], desc: "ปลูกต้นไม้ด้วยกันสองคน ต้องรดน้ำในวันเดียวกันถึงจะโต ครบ 7 วันออกดอกและเปิดข้อความ", price: "ส่งด้วย Lover หรือ Forever", scene: <Plant /> },
  { href: "/card", look: "card", title: ["การ์ดอวยพร", " 3D"], desc: "การ์ดคริสต์มาส วันเกิด ปีใหม่ วาเลนไทน์ ตกแต่งปก เขียนเอง ใส่เพลง แล้วเปิดดูเป็นการ์ดพับ 3D", price: "ฟรี", scene: <OpenCard /> },
  { href: "/jar", look: "jar", title: ["ขวดโหล", ' "เปิดเมื่อ…"'], desc: "เขียนจดหมายใส่ขวดโหล เปิดเมื่อเหนื่อย เปิดเมื่อคิดถึง ตั้งเวลาปลดล็อกทีละใบได้", price: "แต่งฟรี ส่งฟรี", scene: <LetterJar /> },
  { href: "/snowglobe", look: "globe", title: ["ลูกแก้วหิมะ", " 3D"], desc: "ใส่รูปคู่ เขย่าให้หิมะฟุ้ง แล้วเปิดข้อความลับ", price: "ส่งด้วย Lover หรือ Forever", scene: <SnowGlobe /> },
  { href: "/christmas", look: "christmas", title: ["ต้นคริสต์มาส", "ซ่อนคำอวยพร"], desc: "แต่งต้นไม้แล้วซ่อนคำอวยพร 6 ชิ้น ให้คนรับเปิดไฟทั้งต้นด้วยตัวเอง", scene: <LitTree /> },
  { href: "/bouquet", look: "bouquet", title: ["ช่อดอกไม้ 3D"], desc: "เลือกดอกไม้และใบไม้รวม 27 ชนิด ลากจัดเองทีละก้าน ใส่การ์ด รูป และเสียงพูด", scene: <FlowerPot /> },
  { href: "/cake", look: "cake", title: ["เค้ก", "วันเกิด"], desc: "แต่งเค้กหลายชั้น บีบครีม ปักเทียน ให้ผู้รับเป่าเทียนผ่านไมค์ได้จริง แล้วตัดดูไส้", scene: <Cake /> },
  { href: "/crochet", look: "crochet", title: ["ตุ๊กตาถัก"], desc: "สัตว์ถัก 30 แบบ ตั้งชื่อ แต่งตัว เลือกท่า หรือจับคู่ให้เขา บีบแล้วพูดด้วยเสียงคุณ", scene: <Bear /> },
  { href: "/photobooth", look: "photobooth", title: ["โฟโต้บูธ"], desc: "เข้าตู้ 3D ถ่ายแถบรูป ใส่ฟิล์ม สติกเกอร์ ตรายาง ชวนเพื่อนที่อยู่คนละที่มาถ่ายลงแถบเดียวกัน", scene: <PhotoStrip /> },
  { href: "/ask", look: "ask", title: ["บอกรัก"], desc: 'เล่าเรื่องของเราเป็นหนังสือป๊อปอัพ 3D แล้วจบด้วยคำถามสำคัญ ถ้าเขาตกลง คำตอบจะส่งกลับมาให้เห็น', scene: <LoveLetter /> },
];
