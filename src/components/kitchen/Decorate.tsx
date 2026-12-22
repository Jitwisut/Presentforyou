"use client";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { BOWLS, easySpot, finishHalf, ownHalf, placePiece, slips, themeFor, whiskedFor, type KitchenState, type Seat } from "@/lib/kitchen";
import { DIVIDER, kitchenCake, kitchenPieces, placed, topperId } from "@/lib/kitchenCake";
import type { CakeDoc } from "@/lib/cake";
import SceneLoading from "../three/SceneLoading";

const CakeScene = dynamic(() => import("../cake/CakeScene"), { ssr: false, loading: () => <SceneLoading label="กำลังยกเค้กออกมา…" /> });

/** Stage 3: both make the same picture, each on their own half, without seeing the other one. */
export default function Decorate({ room, state, seat, update }: { room: string; state: KitchenState; seat: Seat; update: (fn: (s: KitchenState) => KitchenState) => void }) {
  const mine = state.deco[seat], theirs = state.deco[1 - seat];
  const { game, picks, whisk } = state;
  // the cake itself does not change while it is being decorated
  const { base, pieces } = useMemo(() => {
    const s = { ...state, game, picks, whisk }, all = slips(room, s);
    return { base: kitchenCake(all, Array.from({ length: BOWLS }, (_, b) => whiskedFor(room, s, b))), pieces: kitchenPieces(all) };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only these parts of the state are used
  }, [room, game, picks, whisk]);
  const doc = useMemo<CakeDoc>(() => ({ ...base, piping: [...base.piping, DIVIDER], toppers: placed(pieces, mine.spots, seat) }), [base, pieces, mine.spots, seat]);
  const [piece, setPiece] = useState(() => Math.max(0, mine.spots.indexOf(null)));
  /** the piece under the finger, with the id the scene knows it by */
  const drag = useRef<{ k: number; id: string } | null>(null);
  const left = mine.spots.filter((s) => !s).length;

  const put = (k: number, u: number, v: number) => update((s) => placePiece(s, seat, k, u, v));
  /** The scene edits a cake document: run its edit on an empty one and keep only where the piece ended up. */
  const onCommit = (edit: (d: CakeDoc) => CakeDoc, push: boolean) => {
    if (push) {
      const added = edit({ ...doc, toppers: [] }).toppers[0];
      // nothing added: a piece already on the cake was picked up, onSelect has noted which
      if (!added) return;
      drag.current = null;
      if (!ownHalf(seat, added.u)) return;
      // a finger that lands beside a small piece means that piece, not another one on top of it
      const gaps = mine.spots.map((s) => (s ? Math.hypot(s[0] - added.u, s[1] - added.v) : Infinity)), near = gaps.indexOf(Math.min(...gaps));
      if (gaps[near] < GRAB) {
        drag.current = { k: near, id: added.id };
        return;
      }
      drag.current = { k: piece, id: added.id };
      put(piece, added.u, added.v);
      const next = mine.spots.findIndex((s, i) => !s && i !== piece);
      if (next >= 0) setPiece(next);
    } else if (drag.current) {
      const { k, id } = drag.current;
      const [moved] = edit({ ...doc, toppers: [{ id, kind: pieces[k].kind, tier: 0, u: 9, v: 9, rot: 0, scale: 1 }] }).toppers;
      if (moved && moved.u !== 9) put(k, moved.u, moved.v);
    }
  };
  const onSelect = (id: string | null) => {
    const k = pieces.findIndex((_, i) => topperId(seat, i) === id);
    if (k < 0) return;
    drag.current = { k, id: id! };
  };

  return (
    <>
      <section aria-label="ครึ่งเค้กของคุณ" className="sticker space-y-2 bg-white p-3 text-center">
        <h1 className="font-display text-2xl font-bold">ช่วยกันแต่งเป็น “{themeFor(room, game)}”</h1>
        <p className="text-sm text-ink-soft">คุณแต่ง<b>ครึ่ง{seat === 0 ? "ซ้าย" : "ขวา"}</b> คุยกันได้ แต่จะเห็นครึ่งของอีกคนตอนเสร็จ</p>
        <div className="h-[36dvh] min-h-54 overflow-hidden rounded-2xl border-2 border-ink">
          <CakeScene above doc={doc} className="h-full w-full" lit={UNLIT} tool={mine.done ? undefined : { type: "topper", kind: pieces[piece].kind, color: pieces[piece].color }} onCommit={onCommit} onSelectTopper={onSelect} />
        </div>
        {mine.done ? <p role="status" className="min-h-11 py-2 font-bold">{theirs.done ? "ครบสองครึ่งแล้ว" : "เสร็จแล้ว รออีกคนแต่งครึ่งของเขา…"}</p> : (
          <>
            <div className="flex flex-wrap justify-center gap-1.5">
              {pieces.map((p, k) => (
                <button key={k} className="chip inline-flex items-center gap-1.5 px-2.5 text-sm" aria-pressed={piece === k} onClick={() => setPiece(k)}>
                  <span className="grid size-5 place-items-center rounded-full border border-current text-xs font-bold text-ink" style={{ background: p.dot }}>{mine.spots[k] && <span role="img" aria-label="วางแล้ว">✓</span>}</span>{p.name}{p.big && " (ยักษ์)"}
                </button>
              ))}
            </div>
            <p role="status" className="text-sm">{left ? `แตะบนเค้กเพื่อวาง${pieces[piece].name} เหลือ ${left} ชิ้น` : "วางครบแล้ว ลากเพื่อย้ายได้"}</p>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-ghost px-2" disabled={!left} onClick={() => {
                const k = mine.spots[piece] ? mine.spots.indexOf(null) : piece;
                put(k, ...easySpot(seat, k));
                const next = mine.spots.findIndex((s, i) => !s && i !== k);
                if (next >= 0) setPiece(next);
              }}>วางให้ที</button>
              <button className="btn btn-primary px-2" disabled={left === mine.spots.length} onClick={() => update((s) => finishHalf(s, seat))}>แต่งเสร็จแล้ว</button>
            </div>
          </>
        )}
      </section>
      {!mine.done && theirs.done && <p role="status" className="sticker-sm bg-mint p-3 text-center font-bold">อีกคนแต่งเสร็จแล้ว รอดูของคุณอยู่</p>}
    </>
  );
}
const UNLIT = new Set<string>();
/** how close to a piece (in cake radii) a touch still picks it up */
const GRAB = 0.14;
