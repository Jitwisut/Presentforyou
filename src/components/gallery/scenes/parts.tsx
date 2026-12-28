/** Shapes shared by the gallery drawings, so all of them use one ink colour and one line weight. */
export const INK = "#3f2a52";
export const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function Spark({ x, y, s = 1, fill = "#ffcf3f", className }: { x: number; y: number; s?: number; fill?: string; className?: string }) {
  const d = (n: number) => +(n * s).toFixed(1);
  return (
    <path
      className={className}
      transform={`translate(${x} ${y})`}
      d={`M0 ${d(-16)}Q${d(3)} ${d(-3)} ${d(13)} 0Q${d(3)} ${d(3)} 0 ${d(16)}Q${d(-3)} ${d(3)} ${d(-13)} 0Q${d(-3)} ${d(-3)} 0 ${d(-16)}Z`}
      fill={fill} {...line} strokeWidth={2.6}
    />
  );
}

export function Heart({ x, y, s = 1, fill = "#f7809f", turn = 0, w = 3, className }: { x: number; y: number; s?: number; fill?: string; turn?: number; w?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <g className={className}>
        <path d="M0 17C-34-5-23-27-9-22-3-20 0-14 0-14S3-20 9-22C23-27 34-5 0 17Z" fill={fill} {...line} strokeWidth={w / s} />
        <path d="M-15-9Q-14-15-9-15" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth={3} strokeLinecap="round" />
      </g>
    </g>
  );
}
