import { GuideLinks, Trail } from "@/components/seo/Content";
import { Graph } from "@/components/seo/Graph";
import { metadataFor } from "@/lib/seo/site";
import Showcase from "@/components/cake/Showcase";

export const metadata = metadataFor("/cake/showcase");

export default function ShowcasePage() {
  return (
    <>
      <Graph path="/cake/showcase" />
      <Showcase />
      <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
        <Trail path="/cake/showcase" />
        <h2 className="font-display text-2xl font-bold">หาไอเดียแต่งเค้กวันเกิดอย่างไร?</h2>
        <p>เริ่มจากสีครีมที่ชอบแล้วดูว่าเจ้าของผลงานจับคู่กับของตกแต่งแบบไหน ลองสลับระหว่างเค้กยอดนิยมกับผลงานล่าสุด แตะชิ้นที่ชอบเพื่อดูใกล้ ๆ แล้วกลับไปสร้างเค้กของตัวเอง</p>
        <GuideLinks />
      </section>
    </>
  );
}
