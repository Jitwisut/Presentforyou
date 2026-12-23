"use client";

import { Component } from "react";
import type { SceneKey } from "@/lib/skies";
import { BOOTH_BY_ID, type BoothId } from "@/lib/strip";
import { Scene as BoothScene } from "./LazyBooth";

export const PRINT_MS = 3200;

export interface BoothPreviewProps {
  booth: BoothId;
  stripCanvas?: HTMLCanvasElement | null;
  printStarted?: number | null;
  onTap?: () => void;
  /** The sky around the booth, over this page colour. */
  scene?: SceneKey;
  background?: string;
  /** Space at the top and bottom, in pixels, that the booth leaves to words and buttons. */
  pad?: [number, number];
}

// Keep the editor and the gift usable even when the browser cannot start WebGL
// or takes the context away while the recipient is printing.
export default class BoothPreview extends Component<BoothPreviewProps> {
  state = { unavailable: false };

  static getDerivedStateFromError() {
    return { unavailable: true };
  }

  private handleLoss = () => this.setState({ unavailable: true });

  render() {
    const { booth, onTap, pad } = this.props;
    if (!this.state.unavailable) {
      return <BoothScene {...this.props} onUnavailable={this.handleLoss} />;
    }

    return (
      <div className="grid h-full place-items-center" style={pad && { paddingTop: pad[0], paddingBottom: pad[1] }}>
        <BoothSketch booth={booth} onTap={onTap} />
      </div>
    );
  }
}

// Button thumbnails and the non-WebGL view share the same silhouettes.
export function BoothSketch({ booth, small, onTap }: Pick<BoothPreviewProps, "booth" | "onTap"> & { small?: boolean }) {
  const b = BOOTH_BY_ID[booth];
  const camera = booth === "instant";
  const sign = !["instant", "cat", "garden", "rocket", "frog"].includes(booth);
  return (
    <svg viewBox="0 -54 240 394" role="img" aria-label={small ? undefined : b.th} aria-hidden={small} onClick={onTap}
      className={small ? "h-12 w-10 shrink-0 lg:h-16 lg:w-12" : "h-[86%] w-full"}
      stroke="#3B2F4A" strokeWidth={small ? 6 : 2.5} strokeLinejoin="round">
      <ellipse cx="120" cy="324" rx="105" ry="9" fill="#3B2F4A" opacity=".14" stroke="none" />
      {[42, 176].map(x => <rect key={x} x={x} y="303" width="22" height="21" rx="5" fill={b.trim} />)}
      {booth === "rocket" && <path d="M28 182L4 312H236L212 182M20 70L120 -38L220 70Z" fill={b.accent} />}
      {booth === "cat" && <path d="M25 42L36 -34L120 30L204 -34L215 42Z" fill={b.body} />}
      {booth === "arcade" && [-1, 1].map(d => (
        <rect key={d} x={102 + d * 47} y="-44" width="36" height="99" rx="18" fill={b.trim}
          stroke={b.curtain} strokeWidth="11" transform={`rotate(${d * 20} ${120 + d * 47} 15)`} />
      ))}
      {booth === "castle" && [28, 212].map(x => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect x="-18" y="3" width="36" height="88" fill={b.trim} />
          <path d="M-24 10L0 -44L24 10Z" fill={b.curtain} />
        </g>
      ))}
      {booth === "berry" && <>
        <path d="M10 60C14 4 62 -24 120 -24S226 4 230 60Z" fill="#EE4B68" />
        <path d="M120 -22L74 -30L98 -8L96 12L120 -4L144 12L142 -8L166 -30Z" fill="#7CC47F" />
      </>}
      {booth === "circus" && <>
        <path d="M4 66L120 -36L236 66Z" fill="#FFF6DE" />
        <path d="M4 66L120 -36L62 66ZM120 -36L98 66H142ZM120 -36L178 66H236Z" fill="#E0525A" />
        <path d="M120 -36V-50L142 -43L120 -37" fill={b.accent} />
      </>}
      {booth === "aqua" && <>
        <path d="M184 14C198 6 202 -12 198 -26C212 -30 224 -40 226 -48C236 -30 228 -14 216 -10C220 14 210 34 190 44Z" fill="#4C9CCB" />
        <path d="M26 40C22 -6 64 -26 110 -26S200 -4 200 44V60H30Z" fill="#4C9CCB" />
        <circle cx="54" cy="6" r="4.5" fill="#403354" />
      </>}
      {booth === "fair" && <>
        <circle cx="120" cy="2" r="48" fill="none" stroke="#FFE9B8" strokeWidth={small ? 9 : 8} />
        {[0, 45, 90, 135].map((a) => <path key={a} d="M72 2H168" transform={`rotate(${a} 120 2)`} />)}
        {[0, 60, 120, 180, 240, 300].map((a, i) => <circle key={a} cx="120" cy="-46" r="7" transform={`rotate(${a} 120 2)`} fill={["#FFD257", "#FF8FAB", "#8AD6C0"][i % 3]} />)}
      </>}
      {booth === "snow" && <>
        <rect x="164" y="-40" width="26" height="50" fill={b.curtain} />
        <path d="M2 66L120 -44L238 66Z" fill={b.body} />
        <path d="M-2 70L120 -44L242 70" fill="none" stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" />
      </>}
      {booth === "cloud" && <path d="M24 55Q-17 -4 53 1Q60 -30 91 -19Q120 -60 149 -19Q180 -30 187 1Q257 -4 216 55Z" fill={b.trim} />}
      {camera ? (
        <>
          <rect x="38" y="78" width="47" height="36" rx="8" fill={b.sign} />
          <rect x="6" y="100" width="228" height="212" rx="28" fill={b.body} />
          <rect x="6" y="161" width="228" height="79" rx="8" fill={b.trim} />
          <circle cx="84" cy="200" r="66" fill={b.trim} />
          <circle cx="84" cy="200" r="54" fill="#403354" />
          <circle cx="84" cy="200" r="38" fill="#303560" stroke={b.curtain} strokeWidth="9" />
          <circle cx="70" cy="187" r="9" fill={b.trim} />
        </>
      ) : (
        <>
          <rect x="20" y={booth === "cat" ? 4 : 49} width="200" height={booth === "cat" ? 308 : 263} rx="17" fill={b.body} />
          <rect x="34" y="84" width="112" height="199" rx="5" fill={b.curtain} />
          {[47, 69, 91, 113, 135].map(x => <path key={x} d={`M${x} 86 l-5 195 h10 Z`} fill="#3B2F4A" opacity=".15" stroke="none" />)}
          <rect x="29" y="80" width="122" height="8" rx="4" fill={b.trim} />
        </>
      )}
      {booth === "cat" && <>
        {[84, 156].map(x => <circle key={x} cx={x} cy="37" r="6" fill="#403354" />)}
        <ellipse cx="120" cy="49" rx="8" ry="5" fill={b.accent} />
      </>}
      {booth === "frog" && <>
        {[72, 168].map(x => <g key={x}><circle cx={x} cy="0" r="28" fill="#7CC878" /><circle cx={x} cy="0" r="18" fill="#FFFFFF" /><circle cx={x} cy="2" r="9" fill="#403354" stroke="none" /></g>)}
        <rect x="8" y="6" width="224" height="68" rx="32" fill="#7CC878" />
        <path d="M84 36Q120 62 156 36" fill="none" strokeLinecap="round" />
        {[46, 194].map(x => <ellipse key={x} cx={x} cy="44" rx="12" ry="7" fill="#FF9DB5" stroke="none" />)}
      </>}
      {booth === "garden" && <>
        <path d="M20 68A100 100 0 0 1 220 68" fill={b.body} />
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i} transform={`rotate(${(i - 3) * 25} 120 68)`}>
            <circle cx="120" cy="-24" r="16" fill={i % 2 ? b.trim : b.curtain} />
            <circle cx="120" cy="-24" r="6" fill="#FFD455" stroke="none" />
          </g>
        ))}
      </>}
      {sign && <>
        <rect x="32" y="10" width="176" height="52" rx="12" fill={b.sign} />
        <text x="120" y="39" textAnchor="middle" stroke="none" fill={b.accent} fontSize="21" fontWeight="bold" className="font-display">photo ♥ booth</text>
        {booth === "cafe" ? Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={12 + 24 * i} y="46" width="24" height="34" rx="8" fill={i % 2 ? b.trim : b.accent} />
        )) : Array.from({ length: 9 }, (_, i) => <circle key={i} cx={40 + i * 20} cy="58" r="5" fill="#FFE9A8" strokeWidth="1.5" />)}
      </>}
      <g transform={camera ? "translate(6 42) scale(1 .86)" : undefined}>
        <rect x="156" y="91" width="53" height="166" rx="8" fill={b.trim} />
        <rect x="163" y="101" width="39" height="35" rx="4" fill={b.accent} />
        {["#F48FB1", "#FFC93C", "#7FC8A9"].map((c, i) => <circle key={c} cx={169 + i * 13} cy="153" r="5" fill={c} strokeWidth="1.5" />)}
        <path d="M162 193h41" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
