import DataTable from "@/components/DataTable";
import CopyNote from "@/components/seo/CopyNote";
import type { WishGuide as Guide } from "@/lib/seo/wishes";

/** How to write a message of your own: the answer, a comparison, a fill-in message and what to check. */
export default function WishGuide({ guide }: { guide: Omit<Guide, "short" | "sources"> }) {
  const { table, template } = guide;
  return (
    <section id="guide" className="scroll-mt-20 space-y-4">
      <h2 className="font-display text-2xl font-bold">{guide.title}</h2>
      <p className="leading-7">{guide.intro}</p>
      <div className="sticker-sm overflow-hidden bg-white px-2 sm:px-0">
        <DataTable
          caption={table.caption}
          roomy
          headClass="bg-butter"
          columns={table.columns.map(label => ({ label }))}
          rows={table.rows.map(cells => ({ key: cells[0], cells: [...cells] }))}
        />
      </div>
      <h3 className="font-bold">{template.title}</h3>
      <div className="sticker-sm bg-white p-5">
        <CopyNote text={template.text} />
      </div>
      <p className="leading-7"><strong>ตัวอย่างที่เติมแล้ว:</strong> {template.example}</p>
      {guide.sections.map(([title, text]) => (
        <div key={title}>
          <h3 className="font-bold">{title}</h3>
          <p className="mt-1 leading-7">{text}</p>
        </div>
      ))}
    </section>
  );
}
