"use client";
import dynamic from "next/dynamic";
import SceneLoading from "@/components/three/SceneLoading";
import { useCallback, useState, useRef } from "react";
import { lights } from "@/lib/ornaments";
import { project } from "./orbit";
import Charm from "./Charm";
import Boundary from "./SceneBoundary";
import { Decals, type Editor } from "./Decor";
import Watermark from "../Watermark";
import { colors, newTree, spots, themes, type TreeDoc } from "@/lib/christmas";
import styles from "./tree.module.css";

const TreeScene = dynamic(() => import("./TreeScene"), {
  ssr: false,
  loading: () => <SceneLoading label="กำลังตั้งต้นคริสต์มาส…" />,
});
type Props = {
  editor?: Editor;
  doc?: TreeDoc;
  className?: string;
  active?: number;
  opened?: number[];
  onPick?: (i: number) => void;
};
export default function Tree({ editor, doc = newTree(), className, active, opened, onPick }: Props) {
  const [model, setModel] = useState("loading");
  const ready = useCallback(() => setModel("ready"), []);
  const lost = useCallback(() => setModel("failed"), []);
  const [rotation, rotate] = useState(0);
  // Entering placement mode always returns to the editable front.
  if (editor && rotation !== 0) rotate(0);
  const drag = useRef<{ id: number; x: number; start: number; moved: boolean } | null>(null);
  const canTurn = model === "ready" && !editor;
  const angle = canTurn ? rotation : 0;
  const targets = spots.map(([x, y]) => ({ ...project(x, y, angle), y }));
  const theme = themes[doc.theme];
  const lit = !opened || opened.length === spots.length;
  return (
    <>
      <div
        className={`relative aspect-[360/410] overflow-hidden rounded-[2rem] ${className ?? ""}`}
        style={{
          background: `radial-gradient(ellipse at 50% 55%,${theme.shade},${theme.sky} 74%)`,
          touchAction: canTurn ? "pan-y" : undefined,
        }}
        onPointerDown={(e) => {
          if (!canTurn || !e.isPrimary) return;
          (e.target as Element).setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, start: angle, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId || !canTurn || !e.buttons) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) < 6) return;
          d.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          rotate(d.start + (dx * Math.PI * 2) / e.currentTarget.clientWidth);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <svg viewBox="0 0 360 410" className="h-full w-full" aria-hidden="true">
          <circle cx="180" cy="205" r="157" fill="#a5ecde" opacity=".055" />
          <path d="M46 37a24 24 0 1 0 30 30A28 28 0 0 1 46 37" fill="#ffe9b9" />
          {Array.from({ length: 72 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 139) % 360}
              cy={(i * i * 17 + i * 23) % 390}
              r={i % 4 === 0 ? 2 : 1}
              fill="white"
              opacity=".7"
            />
          ))}
          <path d="M0 349Q72 328 183 361T360 342V410H0" fill="#b6d6ec" />
          <path d="M0 367Q107 385 222 355T360 365V410H0" fill="#f3faff" />
          <ellipse cx="180" cy="384" rx="116" ry="11" fill="#d9e6ee" />
          {model !== "ready" && (
            <>
              <path d="M147 339H213L206 384H154Z" fill="#b85440" stroke="#733f38" strokeWidth="4" />
              <path d="M151 365H209" stroke="#ffd681" strokeWidth="6" />
            </>
          )}
          {model !== "ready" &&
            [2, 1, 0].map((i) => (
              <g
                key={i}
                transform={`translate(180 ${50 + i * 61}) scale(${0.62 + i * 0.24} ${0.76 + i * 0.16})`}
              >
                <path
                  d="M0 0Q-44 91 -129 151Q-138 168 -91 163Q-83 183 -45 171Q0 201 45 171Q83 183 91 163Q138 168 129 151Q44 91 0 0"
                  fill={theme.shade}
                />
                <path
                  d="M0 0Q-48 96 -130 151Q-101 157 -74 136Q-77 166 -32 145Q0 183 32 145Q77 166 74 136Q101 157 130 151Q48 96 0 0"
                  fill={theme.tree}
                />
                <path
                  d="M-122 147Q-94 151 -74 136Q-74 161 -32 145Q0 177 32 145Q74 161 74 136Q94 151 122 147"
                  stroke={doc.frost === 2 ? "none" : "#d6f0e5"}
                  strokeWidth={doc.frost === 1 ? 12 : 6}
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            ))}
        </svg>
        {(onPick || opened || editor || active !== undefined) && model !== "failed" && (
          <div className="absolute inset-0 pointer-events-none">
            <Boundary lost={lost}>
              <TreeScene
                angle={angle}
                lit={lit}
                palette={doc.lights}
                ready={ready}
                lost={lost}
                color={theme.tree}
                frost={doc.frost}
              />
            </Boundary>
          </div>
        )}
        <svg
          viewBox="0 0 360 410"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {model !== "ready" &&
            [0, 1, 2].map((i) => (
              <g key={i} transform={`translate(180 ${103 + i * 75}) scale(${0.27 + i * 0.29} 1)`}>
                <path d="M-115 0Q0 58 115 0" fill="none" stroke="#ffc76c" strokeWidth="2" />
              </g>
            ))}
          {model !== "ready" && lit && (
            <g className={styles.lights}>
              {[0, 1, 2].flatMap((row) =>
                Array.from({ length: 7 + row * 4 }, (_, j) => {
                  const t = j / (6 + row * 4);
                  return (
                    <circle
                      key={row + "-" + j}
                      cx={180 + (2 * t - 1) * 115 * (0.27 + row * 0.29)}
                      cy={103 + row * 75 + 116 * t * (1 - t)}
                      r="3.4"
                      fill={lights[doc.lights][j % lights[doc.lights].length]}
                    />
                  );
                }),
              )}
            </g>
          )}
          <g transform="translate(180 48) scale(1.38)" className={lit ? styles.lights : ""}>
            <Charm
              kind={[2, 4, 1, 6][doc.topper]}
              color={lit ? ["#ffcf57", "#ea4660", "#ff88ad", "#d6faff"][doc.topper] : "#c1ccda"}
            />
          </g>
        </svg>
        <Decals angle={angle} items={doc.decor} editor={editor} />
        <svg
          viewBox="0 0 360 410"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {doc.wishes.map(
            (w, i) =>
              targets[i].visible && (
                <g key={i} transform={`translate(${targets[i].x} ${targets[i].y})`}>
                  <path d="M0 -34V-16" stroke="#edc366" strokeWidth="2" />
                  {opened && !opened.includes(i) && (
                    <circle r="24" fill="#ffe9b622" stroke="#fff5cb" strokeDasharray="3 4" />
                  )}
                  {active === i && (
                    <circle r="26" stroke="white" strokeDasharray="4 3" strokeWidth="2" fill="#fff3" />
                  )}
                  <Charm kind={w.kind} color={colors[w.color]} />
                  {opened?.includes(i) && (
                    <path d="M10 13l5 5 10 -12" stroke="white" strokeWidth="4" fill="none" />
                  )}
                </g>
              ),
          )}
        </svg>
        {!editor && <Watermark className="bottom-2 right-3 w-24" />}
        {onPick &&
          targets.map(
            ({ x, y, visible }, i) =>
              visible && (
                <button
                  key={i}
                  type="button"
                  aria-label={`ของประดับชิ้นที่ ${i + 1}${opened?.includes(i) ? " อ่านแล้ว" : ""}`}
                  aria-pressed={active === i}
                  className="absolute aspect-square w-[17%] min-w-11 -translate-x-1/2 -translate-y-1/2 rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                  style={{ left: x / 3.6 + "%", top: y / 4.1 + "%" }}
                  onClick={() => onPick(i)}
                />
              ),
          )}
      </div>
      {canTurn && (
        <div className="mt-2 flex justify-center gap-2 items-center text-xs font-bold">
          <span className="text-ink-soft font-normal">
            {targets.some((t) => t.visible) ? "ลากซ้ายขวา" : "ด้านหลังต้นไม้"}
          </span>
          <button
            type="button"
            className="chip min-h-11 !px-3"
            onClick={() => rotate(angle + Math.PI / 4)}
            aria-label="หมุนต้นไม้ 45 องศา"
          >
            หมุน 3D
          </button>
          <button type="button" className="chip min-h-11 !px-3" onClick={() => rotate(0)}>
            หันกลับ
          </button>
        </div>
      )}
    </>
  );
}
