import { Render } from "../Covers";
import m from "../motion.module.css";

/** The camera is fixed for all four passes so roots stay in the soil. */
export default function Plant() {
  return (
    <svg viewBox="70 16 160 275" preserveAspectRatio="xMidYMax meet" fill="none">
      <Render part="pot" width="300" height="324" />
      <g className={m.sway} style={{ transformOrigin: "150px 201px" }}>
        <Render part="stem" width="300" height="324" />
        <g className={m.leaf} style={{ transformOrigin: "150px 136px", animationDelay: "150ms" }}>
          <Render part="leaves" width="300" height="324" />
        </g>
        <g className={m.bloom} style={{ transformOrigin: "150px 97px" }}>
          <Render part="bloom" width="300" height="324" />
        </g>
      </g>
    </svg>
  );
}
