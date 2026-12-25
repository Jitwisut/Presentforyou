import type { ReactNode } from "react";

/**
 * A table that fits the box it is in: columns where there is room, and in a narrow box one block per row with the
 * column name beside each value, so nothing is cut off or hidden behind sideways scrolling (`stack:` in globals.css).
 * The roles are written out because browsers drop table semantics once `display` changes.
 */
export default function DataTable({ columns, rows, caption, captionHidden = false, few = false, roomy = false, headClass = "" }: {
  /** The first column names the row. `end` lines numbers up on the right, `nowrap` keeps short values on one line. */
  columns: { label: string; end?: boolean; nowrap?: boolean }[];
  rows: { key: string; cells: ReactNode[] }[];
  caption: string;
  captionHidden?: boolean;
  /** Few short columns: keep them side by side in a smaller box. */
  few?: boolean;
  /** Reading size, for pages rather than panels. */
  roomy?: boolean;
  headClass?: string;
}) {
  const pad = roomy ? "p-2 sm:p-3" : "px-2 py-2.5";
  return (
    <div className={few ? "@container/few" : "@container/wide"}>
      <table role="table" className={`w-full text-left text-sm stack:block ${roomy ? "sm:text-base" : ""}`}>
        <caption className={captionHidden ? "sr-only" : "p-3 text-left font-bold stack:block"}>{caption}</caption>
        <thead role="rowgroup" className={`${headClass} stack:sr-only`}>
          <tr role="row">
            {columns.map((c) => (
              <th key={c.label} role="columnheader" scope="col" className={`${pad} whitespace-nowrap ${roomy ? "" : "text-xs text-ink-soft"} ${c.end ? "text-right" : ""}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="stack:block">
          {rows.map((row) => (
            <tr key={row.key} role="row" className={`border-t border-ink/15 stack:block stack:space-y-1.5 stack:py-3 ${roomy ? "align-top" : ""}`}>
              {row.cells.map((cell, i) => {
                const { label, end, nowrap } = columns[i];
                if (i === 0) return <th key={label} role="rowheader" scope="row" className={`${pad} stack:block stack:py-0`}>{cell}</th>;
                return (
                  <td key={label} role="cell" className={`${pad} stack:grid stack:grid-cols-[6.5rem_minmax(0,1fr)] stack:items-baseline stack:gap-3 stack:py-0 ${end ? "text-right stack:text-left" : ""} ${nowrap ? "whitespace-nowrap" : ""}`}>
                    <span aria-hidden className="hidden text-xs text-ink-soft stack:block">{label}</span>
                    <div>{cell}</div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
