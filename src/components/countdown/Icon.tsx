export default function Icon({ className }: { className?: string }) {
  const rays = Array.from({ length: 10 }, (_, i) => (i * Math.PI) / 5);
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="60" r="50" fill="#2b2a63" stroke="#392d46" strokeWidth="3" />
      {rays.map((a, i) => (
        <g key={i}>
          <path d={`M${(60 + Math.cos(a) * 13).toFixed(1)} ${(50 + Math.sin(a) * 13).toFixed(1)}L${(60 + Math.cos(a) * 26).toFixed(1)} ${(50 + Math.sin(a) * 26).toFixed(1)}`} stroke={i % 2 ? "#ffc85a" : "#ff8fb8"} strokeWidth="4" />
          <circle cx={(60 + Math.cos(a) * 34).toFixed(1)} cy={(50 + Math.sin(a) * 34).toFixed(1)} r="2.6" fill={i % 2 ? "#fff3cf" : "#ffe1ec"} />
        </g>
      ))}
      <path d="M60 58l-7-7a4.6 4.6 0 0 1 7-6a4.6 4.6 0 0 1 7 6Z" fill="#ffe1ec" />
      <path d="M60 104V80" stroke="#ffc85a" strokeWidth="3" strokeDasharray="1 7" />
    </svg>
  );
}
