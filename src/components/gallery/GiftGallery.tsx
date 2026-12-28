import { Fragment } from "react";
import DropGrid from "@/components/DropGrid";
import ProductLink from "@/components/ProductLink";
import Thai from "@/components/Thai";
import { GIFTS } from "./gifts";
import PlayGifts from "./PlayGifts";
import Trail from "./Trail";
import { CoverPlayback } from "./Covers";
import { Bow } from "./scenes/pictures";
import m from "./motion.module.css";
import s from "./gallery.module.css";

/** Browsers cut "ป๊อปอัพ" in two. Kept whole here and not in <Thai>, which would change the markup of the search pages. */
function Desc({ children }: { children: string }) {
  return children.split(/(ป๊อปอัพ)/).map((part, i) => i % 2
    ? <Fragment key={i}><wbr /><span className="whitespace-nowrap">{part}</span></Fragment>
    : <Thai key={i}>{part}</Thai>);
}

/**
 * The gift gallery on the home page. Every tile has the same three parts (frame, drawing, words) so screen
 * readers and tests meet one structure; gallery.module.css gives each gift its own frame and composition.
 */
export default function GiftGallery() {
  return (
    <section id="products" className={`scroll-mt-20 py-6 ${s.section}`}>
      <div className={s.heading}>
        <h2 className="font-display text-[1.65rem] font-bold leading-snug sm:text-4xl">เลือกของขวัญที่อยากทำ</h2>
        <div className={s.coverBar}><Bow /><CoverPlayback /></div>
      </div>
      <Trail>
        <DropGrid className={`grid ${s.wall}`}>
          {GIFTS.map(({ href, title, desc, price, scene, look }) => (
            <ProductLink key={href} href={href} data-gift={look ?? "plain"} className={`${s.tile} ${s[look ?? "plain"]}`}>
              <span aria-hidden className={s.frame} />
              <span aria-hidden className={`${s.art} ${m.enter}`}>{scene}</span>
              <div className={s.words}>
                <h3 className={`font-display ${s.title}`}>{title.map((part) => <Fragment key={part}><wbr /><span>{part}</span></Fragment>)}</h3>
                <div className={s.more}>
                  <p className={s.desc}><Desc>{desc}</Desc></p>
                  {price && <p className={s.price}>{price}</p>}
                  <span className={`btn btn-ghost ${s.start}`}>เริ่มทำ →</span>
                </div>
              </div>
            </ProductLink>
          ))}
        </DropGrid>
      </Trail>
      <PlayGifts within="products" />
    </section>
  );
}
