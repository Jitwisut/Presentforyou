import { Render } from "../Covers";
import { Heart, Spark } from "./parts";
import m from "../motion.module.css";

export default function OpenCard() {
  return (
    <svg viewBox="0 0 340 320" preserveAspectRatio="xMidYMid meet" fill="none">
      <g transform="rotate(-8 170 176)">
        <svg x="168" y="58" width="158" height="226" viewBox="158 0 158 226" style={{ overflow: "hidden" }}>
          <Render part="inside" width="316" height="226" />
        </svg>
        <g className={m.page}>
          <svg className={m.writing} x="10" y="58" width="158" height="226" viewBox="0 0 158 226" style={{ overflow: "hidden" }}>
            <Render part="inside" width="316" height="226" />
          </svg>
          <g className={m.cover}>
            <Render part="card" x="0" y="58" width="158" height="226" transform="translate(168 0) scale(-1 1)" />
          </g>
        </g>
        <Spark x={146} y={252} s={0.85} className={m.twinkleBox} />
      </g>
      <Heart x={92} y={28} s={0.95} turn={-12} className={m.beat} />
      <Spark x={186} y={26} s={1.2} className={m.twinkleBox} />
      <Spark x={318} y={104} s={0.9} className={m.twinkleBox} />
      <Spark x={16} y={176} s={0.85} className={m.twinkleBox} />
    </svg>
  );
}
