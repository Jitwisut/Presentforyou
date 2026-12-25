import { Fragment } from "react";

/**
 * Browsers break Thai lines with a word list that misses some of our words and
 * cuts them mid-syllable ("พาสเท|ล", "แพ็กเก|จ"). These stay in one piece.
 */
const WHOLE = /(พาสเทล|เคาต์ดาวน์|แพ็กเกจ|สติกเกอร์|คริสต์มาส|แชต|ของขวัญ|คำอวยพร)/;

export default function Thai({ children }: { children: string }) {
  const parts = children.split(WHOLE); // text, word, text, word, …, text
  return parts.map((part, i) => i % 2 ? (
    <Fragment key={i}>
      {/* Safari only breaks next to a nowrap word where it is told it may */}
      {/[ก-๙]$/.test(parts[i - 1] || parts[i - 2] || "") && <wbr />}
      <span className="whitespace-nowrap">{part}</span>
      {/^[ก-ฮเ-ไ]/.test(parts[i + 1]) && <wbr />}
    </Fragment>
  ) : part);
}
