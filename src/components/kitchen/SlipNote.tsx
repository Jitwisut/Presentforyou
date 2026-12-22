import type { Slip } from "@/lib/kitchen";
import JarPicture from "./JarPicture";

/** What was asked for next to what went in: the part people laugh about. */
export default function SlipNote({ slip }: { slip: Slip }) {
  return (
    <div role="status" className={`sticker-sm flex items-center justify-center gap-4 p-3 ${slip.right ? "bg-mint" : "bg-butter"}`}>
      <figure className="text-center text-xs"><JarPicture jar={slip.asked} className="mx-auto w-12" /><figcaption>ที่บอก</figcaption></figure>
      <figure className="text-center text-xs"><JarPicture jar={slip.got} className="mx-auto w-12" /><figcaption>ที่หยิบ</figcaption></figure>
      <p className="font-bold">{slip.right ? "ตรงเป๊ะ" : <>คนละขวด<br /><span className="text-sm font-normal">แต่ใส่ไปแล้ว</span></>}</p>
    </div>
  );
}
