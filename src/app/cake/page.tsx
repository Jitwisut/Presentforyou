import type { Metadata } from "next";
import CakeBuilder from "@/components/cake/CakeBuilder";

export const metadata: Metadata = {
  title: "แต่งเค้กวันเกิด 3D — presentforyou",
  description: "แต่งเค้กเอง บีบครีม โรยหน้า ปักเทียน แล้วส่งให้เขาเป่าเทียนผ่านไมค์ได้จริง",
};

export default async function CakePage({ searchParams }: PageProps<"/cake">) {
  const sp = await searchParams;
  const edit = typeof sp.edit === "string" ? sp.edit : null;
  return <CakeBuilder key={edit ?? "new"} editId={edit} />;
}
