import type { Metadata } from "next";
import Header from "@/components/Header";
import JarPicture from "@/components/kitchen/JarPicture";
import Start from "@/components/kitchen/Start";

// A prototype to play with a few couples: not linked from the site and kept out of search until it is a real gift.
export const metadata: Metadata = {
  title: "ครัวสองเรา เกมทำเค้กสองคน | presentmellow",
  description: "คนหนึ่งเห็นสูตร อีกคนเห็นวัตถุดิบ คุยกันให้รู้เรื่องแล้วทำเค้กก้อนเดียวกัน",
  robots: { index: false, follow: false },
};

const steps = [
  ["ส่งลิงก์ให้อีกคน", "แล้วโทรหากันไว้ หรือนั่งข้างกันก็ได้ แต่ห้ามแอบดูจอ"],
  ["คนหนึ่งเห็นขวดที่ต้องใช้", "บอกให้ละเอียด เพราะขวดบนชั้นหน้าตาคล้ายกันหมด"],
  ["อีกคนหยิบตามที่ได้ยิน", "แล้วสลับหน้าที่ รอบสุดท้ายต้องพูดและหยิบพร้อมกัน"],
];

export default function Page() {
  return (
    <>
      <Header compact />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-md space-y-5 px-4 py-6">
        <div className="text-center">
          <div className="flex items-end justify-center gap-1" aria-hidden>
            <JarPicture hidden className="w-20 -rotate-6" jar={{ shape: 0, face: 0, lid: 0, color: 0 }} />
            <JarPicture hidden className="w-24" jar={{ shape: 1, face: 4, lid: 1, color: 4 }} />
            <JarPicture hidden className="w-20 rotate-6" jar={{ shape: 2, face: 3, lid: 3, color: 2 }} />
          </div>
          <h1 className="font-display mt-3 text-3xl font-bold">ครัวสองเรา</h1>
          <p className="mt-1 text-ink-soft">เกมทำเค้กสองคน ต้องคุยกันถึงจะทำสำเร็จ</p>
        </div>
        <ol className="sticker space-y-3 bg-white p-4">
          {steps.map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-butter font-bold" aria-hidden>{i + 1}</span>
              <span><b>{title}</b><br /><span className="text-sm text-ink-soft">{body}</span></span>
            </li>
          ))}
        </ol>
        <Start />
        <p className="text-center text-sm text-ink-soft">เล่นสองเครื่อง ไม่ต้องล็อกอิน</p>
      </main>
    </>
  );
}
