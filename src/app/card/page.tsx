import CardBuilder from "@/components/card/CardBuilder";
export const metadata = { title: "การ์ดอวยพร 3D — presentmellow" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const id = typeof edit === "string" ? edit : null;
  return <CardBuilder key={id ?? "new"} editId={id} />;
}
